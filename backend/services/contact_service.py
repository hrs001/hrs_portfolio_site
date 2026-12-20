from datetime import datetime, timezone

from fastapi import HTTPException, status

from schemas.contact import ContactMessageCreate, ContactMessageStored
from services.contact_rate_limiter import InMemoryRateLimiter
from services.contact_storage import ContactRecord, ContactStorage
from services.email_notifier import EmailNotifier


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

    def submit(self, payload: ContactMessageCreate, client_key: str) -> ContactMessageStored:
        if payload.website:
            # Honeypot triggered — pretend success without storing.
            return ContactMessageStored(
                stored=True,
                notification_sent=False,
                message="Thank you. Your message has been received.",
            )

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