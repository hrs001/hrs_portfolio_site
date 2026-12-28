from collections import OrderedDict
from datetime import datetime, timezone
import hashlib
import threading
import time

from fastapi import HTTPException, status

from schemas.contact import ContactMessageCreate, ContactMessageStored
from services.contact_rate_limiter import InMemoryRateLimiter
from services.contact_storage import ContactRecord, ContactStorage
from services.email_notifier import EmailNotifier

_IDEMPOTENCY_MAX_ENTRIES = 512
_IDEMPOTENCY_TTL_SECONDS = 3600.0


class ContactService:
    def __init__(
        self,
        storage: ContactStorage,
        notifier: EmailNotifier,
        rate_limiter: InMemoryRateLimiter,
    ) -> None:
        self._storage = storage
        self._notifier = notifier
        self._rate_limiter = rate_limiter
        self._idempotency_lock = threading.Lock()
        self._idempotency_cache: OrderedDict[str, tuple[float, ContactMessageStored]] = (
            OrderedDict()
        )
        self._inflight_keys: dict[str, threading.Lock] = {}

    @staticmethod
    def _build_idempotency_cache_key(
        client_key: str,
        idempotency_key: str,
        payload: ContactMessageCreate,
    ) -> str:
        fingerprint = hashlib.sha256(
            f"{payload.name}\0{payload.email}\0{payload.message}".encode("utf-8")
        ).hexdigest()[:16]
        return f"{client_key}:{idempotency_key[:128]}:{fingerprint}"

    def _prune_expired_idempotency(self, now_mono: float) -> None:
        expired = [
            key
            for key, (created_mono, _resp) in self._idempotency_cache.items()
            if now_mono - created_mono > _IDEMPOTENCY_TTL_SECONDS
        ]
        for key in expired:
            self._idempotency_cache.pop(key, None)
        while len(self._idempotency_cache) > _IDEMPOTENCY_MAX_ENTRIES:
            self._idempotency_cache.popitem(last=False)

    def submit(
        self,
        payload: ContactMessageCreate,
        client_key: str,
        *,
        idempotency_key: str | None = None,
    ) -> ContactMessageStored:
        if payload.website:
            # Honeypot triggered — pretend success without storing.
            return ContactMessageStored(
                stored=True,
                notification_sent=False,
                message="Thank you. Your message has been received.",
            )

        cleaned_idem = (idempotency_key or "").strip() or None
        cache_key: str | None = None
        key_lock: threading.Lock | None = None

        if cleaned_idem is not None:
            cache_key = self._build_idempotency_cache_key(
                client_key,
                cleaned_idem,
                payload,
            )
            with self._idempotency_lock:
                now_mono = time.monotonic()
                self._prune_expired_idempotency(now_mono)
                cached = self._idempotency_cache.get(cache_key)
                if cached is not None:
                    return cached[1]
                key_lock = self._inflight_keys.get(cache_key)
                if key_lock is None:
                    key_lock = threading.Lock()
                    self._inflight_keys[cache_key] = key_lock

        if key_lock is not None and cache_key is not None:
            with key_lock:
                with self._idempotency_lock:
                    cached = self._idempotency_cache.get(cache_key)
                    if cached is not None:
                        return cached[1]
                try:
                    result = self._execute_submission(payload, client_key)
                    with self._idempotency_lock:
                        self._prune_expired_idempotency(time.monotonic())
                        self._idempotency_cache[cache_key] = (time.monotonic(), result)
                    return result
                finally:
                    with self._idempotency_lock:
                        self._inflight_keys.pop(cache_key, None)

        return self._execute_submission(payload, client_key)

    def _execute_submission(
        self,
        payload: ContactMessageCreate,
        client_key: str,
    ) -> ContactMessageStored:
        if not self._rate_limiter.allow(client_key):
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many submissions. Please try again later.",
            )

        record = ContactRecord(
            name=payload.name,
            email=str(payload.email),
            message=payload.message,
            submitted_at=datetime.now(timezone.utc),
        )
        self._storage.append(record)
        notification_sent = self._notifier.notify_owner(record)

        message = "Thank you. Your message has been received."
        if not notification_sent:
            message = (
                "Thank you. Your message has been saved successfully. "
                "Notification delivery is delayed; you do not need to resubmit."
            )

        return ContactMessageStored(
            stored=True,
            notification_sent=notification_sent,
            message=message,
        )
