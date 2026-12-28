"""Build, hash, validate, and atomically publish consolidated public portfolio JSON."""

from __future__ import annotations

import hashlib
import json
import logging
import threading
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Literal

from core.settings import Settings
from integrations.vercel_blob import BlobStore, VercelBlobStore, sanitize_blob_error
from schemas.cms_content import CmsContentSnapshot
from schemas.public_snapshot import (
    PublicPortfolioContent,
    PublicPortfolioSnapshot,
    PublishedSnapshotManifest,
)
from services.cms_api import (
    get_beyond,
    get_featured_work,
    get_hero,
    get_journey,
    get_navigation,
    get_profile_overview,
    get_profile_response,
    list_archive_projects,
    list_featured_projects,
)

logger = logging.getLogger(__name__)

PublishOutcome = Literal["published", "unchanged", "unconfigured", "failed"]


@dataclass(frozen=True)
class PublishedSnapshotState:
    version: str
    content_hash: str
    snapshot_url: str | None
    published_at: datetime | None


@dataclass(frozen=True)
class SnapshotPublishResult:
    outcome: PublishOutcome
    changed: bool
    version: str | None
    content_hash: str | None
    snapshot_url: str | None
    byte_size: int = 0
    error: str | None = None


def build_public_portfolio_content(
    cms_snapshot: CmsContentSnapshot,
) -> PublicPortfolioContent:
    """Normalize public-only CMS content using existing section approval rules."""
    return PublicPortfolioContent(
        navigation=get_navigation(cms_snapshot),
        hero=get_hero(cms_snapshot),
        profile_overview=get_profile_overview(cms_snapshot),
        profile=get_profile_response(cms_snapshot),
        journey=get_journey(cms_snapshot),
        featured_work=get_featured_work(cms_snapshot),
        beyond=get_beyond(cms_snapshot),
        projects=list_archive_projects(cms_snapshot),
        featured_projects=list_featured_projects(cms_snapshot),
    )


def compute_public_content_hash(content: PublicPortfolioContent) -> str:
    """Compute deterministic SHA-256 hash over canonical normalized public content."""
    canonical_payload = content.model_dump(mode="json")
    canonical_json = json.dumps(
        canonical_payload,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    )
    return hashlib.sha256(canonical_json.encode("utf-8")).hexdigest()


def build_public_portfolio_snapshot(
    cms_snapshot: CmsContentSnapshot,
) -> tuple[PublicPortfolioSnapshot, bytes]:
    """Construct and validate the deterministic consolidated public JSON snapshot."""
    content = build_public_portfolio_content(cms_snapshot)
    content_hash = compute_public_content_hash(content)
    version = f"v1-{content_hash[:12]}"
    public_snapshot = PublicPortfolioSnapshot.model_validate(
        {
            "schema_version": 1,
            "version": version,
            "content_hash": content_hash,
            "content": content.model_dump(mode="json"),
        }
    )
    deterministic_bytes = json.dumps(
        public_snapshot.model_dump(mode="json"),
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    ).encode("utf-8")
    return public_snapshot, deterministic_bytes


def build_blob_store_from_settings(settings: Settings) -> BlobStore | None:
    token = (settings.blob_read_write_token or "").strip()
    if not token:
        return None
    return VercelBlobStore(token=token)


class SnapshotPublisher:
    """Coordinates hash comparison, immutable versioned uploads, and latest.json updates."""

    def __init__(self, *, store: BlobStore | None = None) -> None:
        self._lock = threading.RLock()
        self._injected_store = store
        self._state: PublishedSnapshotState | None = None

    def get_state(self) -> PublishedSnapshotState | None:
        with self._lock:
            return self._state

    def _resolve_store(self, settings: Settings) -> BlobStore | None:
        if self._injected_store is not None:
            return self._injected_store
        return build_blob_store_from_settings(settings)

    def _recover_remote_manifest(
        self,
        store: BlobStore,
        latest_path: str,
    ) -> PublishedSnapshotState | None:
        raw = store.get_json(latest_path)
        if not raw:
            return None
        try:
            manifest = PublishedSnapshotManifest.model_validate(raw)
        except Exception as exc:
            logger.warning("Ignoring invalid remote latest.json manifest: %s", exc)
            return None
        return PublishedSnapshotState(
            version=manifest.version,
            content_hash=manifest.content_hash,
            snapshot_url=manifest.snapshot_url,
            published_at=manifest.published_at,
        )

    def sync_snapshot(
        self,
        cms_snapshot: CmsContentSnapshot,
        settings: Settings,
        *,
        now: datetime | None = None,
    ) -> SnapshotPublishResult:
        public_snapshot, snapshot_bytes = build_public_portfolio_snapshot(cms_snapshot)
        byte_size = len(snapshot_bytes)
        timestamp = now or datetime.now(timezone.utc)
        if timestamp.tzinfo is None:
            timestamp = timestamp.replace(tzinfo=timezone.utc)

        store = self._resolve_store(settings)
        with self._lock:
            prior = self._state

            # Local / unconfigured mode: track deterministic hash in memory without remote upload.
            if store is None:
                changed = prior is None or prior.content_hash != public_snapshot.content_hash
                self._state = PublishedSnapshotState(
                    version=public_snapshot.version,
                    content_hash=public_snapshot.content_hash,
                    snapshot_url=None,
                    published_at=timestamp if changed else (prior.published_at if prior else timestamp),
                )
                return SnapshotPublishResult(
                    outcome="unconfigured",
                    changed=changed,
                    version=public_snapshot.version,
                    content_hash=public_snapshot.content_hash,
                    snapshot_url=None,
                    byte_size=byte_size,
                )

            prefix = (settings.blob_prefix or "cms").strip().strip("/") or "cms"
            latest_path = f"{prefix}/latest.json"
            snapshot_path = (
                f"{prefix}/snapshots/portfolio-{public_snapshot.content_hash[:12]}.json"
            )

            try:
                if prior is None or prior.snapshot_url is None:
                    recovered = self._recover_remote_manifest(store, latest_path)
                    if recovered is not None:
                        prior = recovered
                        self._state = recovered

                if (
                    prior is not None
                    and prior.content_hash == public_snapshot.content_hash
                    and prior.snapshot_url
                ):
                    return SnapshotPublishResult(
                        outcome="unchanged",
                        changed=False,
                        version=prior.version,
                        content_hash=prior.content_hash,
                        snapshot_url=prior.snapshot_url,
                        byte_size=byte_size,
                    )

                # 1. Upload immutable versioned snapshot first (long cache lifetime).
                uploaded_snapshot = store.put_json(
                    snapshot_path,
                    snapshot_bytes,
                    cache_control_max_age=settings.blob_snapshot_max_age_seconds,
                    allow_overwrite=True,
                )

                # 2. Update latest.json pointer ONLY after versioned snapshot upload succeeded.
                manifest = PublishedSnapshotManifest(
                    schema_version=1,
                    version=public_snapshot.version,
                    content_hash=public_snapshot.content_hash,
                    snapshot_url=uploaded_snapshot.url,
                    published_at=timestamp,
                )
                manifest_bytes = json.dumps(
                    manifest.model_dump(mode="json"),
                    sort_keys=True,
                    separators=(",", ":"),
                    ensure_ascii=False,
                ).encode("utf-8")
                store.put_json(
                    latest_path,
                    manifest_bytes,
                    cache_control_max_age=settings.blob_latest_max_age_seconds,
                    allow_overwrite=True,
                )

                # 3. Best-effort cleanup of older versioned snapshots while retaining active + recent N.
                self._cleanup_old_snapshots(
                    store=store,
                    prefix=f"{prefix}/snapshots/portfolio-",
                    keep_count=max(2, int(settings.blob_max_retained_snapshots)),
                    protected_urls={
                        u
                        for u in (
                            uploaded_snapshot.url,
                            prior.snapshot_url if prior else None,
                        )
                        if u
                    },
                )

                new_state = PublishedSnapshotState(
                    version=public_snapshot.version,
                    content_hash=public_snapshot.content_hash,
                    snapshot_url=uploaded_snapshot.url,
                    published_at=timestamp,
                )
                self._state = new_state
                logger.info(
                    "Published new CMS snapshot %s (%d bytes) -> %s",
                    public_snapshot.version,
                    byte_size,
                    uploaded_snapshot.url,
                )
                return SnapshotPublishResult(
                    outcome="published",
                    changed=True,
                    version=new_state.version,
                    content_hash=new_state.content_hash,
                    snapshot_url=new_state.snapshot_url,
                    byte_size=byte_size,
                )
            except Exception as exc:
                safe_error = sanitize_blob_error(exc, settings.blob_read_write_token)
                logger.error("Failed publishing CMS snapshot to Blob storage: %s", safe_error)
                return SnapshotPublishResult(
                    outcome="failed",
                    changed=False,
                    version=prior.version if prior else None,
                    content_hash=prior.content_hash if prior else None,
                    snapshot_url=prior.snapshot_url if prior else None,
                    byte_size=byte_size,
                    error=safe_error,
                )

    @staticmethod
    def _cleanup_old_snapshots(
        *,
        store: BlobStore,
        prefix: str,
        keep_count: int,
        protected_urls: set[str],
    ) -> None:
        try:
            blobs = store.list_blobs(prefix)
            if len(blobs) <= keep_count:
                return
            sorted_blobs = sorted(
                blobs,
                key=lambda b: (b.uploaded_at or "", b.pathname),
                reverse=True,
            )
            kept_urls = set(protected_urls)
            deletable_urls: list[str] = []
            for blob in sorted_blobs:
                if blob.url in kept_urls:
                    continue
                if len(kept_urls) < keep_count:
                    kept_urls.add(blob.url)
                else:
                    deletable_urls.append(blob.url)
            if deletable_urls:
                store.delete_blobs(deletable_urls)
        except Exception as exc:
            logger.warning("Snapshot retention cleanup skipped: %s", exc)
