"""Process-wide CMS synchronization lock, cooldown, and Blob publishing coordinator."""

from __future__ import annotations

import logging
import math
import threading
import time
from collections.abc import Callable
from datetime import datetime

from core.content_cache import ContentCache
from core.content_runtime import get_content_cache
from core.settings import Settings, get_settings
from schemas.public_snapshot import CmsActivateResponse
from services.content_refresh import (
    ContentRefreshResult,
    FetchWorksheetsFn,
    cms_sheets_configured,
    run_configured_cms_refresh,
)
from services.snapshot_publisher import (
    SnapshotPublisher,
    SnapshotPublishResult,
    build_public_portfolio_snapshot,
)

logger = logging.getLogger(__name__)


class CmsSyncCoordinator:
    """Ensures at most one Google Sheets sync runs at a time with configurable cooldown."""

    def __init__(
        self,
        *,
        cache: ContentCache | None = None,
        publisher: SnapshotPublisher | None = None,
        refresh_runner: Callable[..., ContentRefreshResult] | None = None,
        monotonic_clock: Callable[[], float] | None = None,
    ) -> None:
        self._cache = cache
        self._publisher = publisher or SnapshotPublisher()
        self._refresh_runner = refresh_runner or run_configured_cms_refresh
        self._monotonic = monotonic_clock or time.monotonic
        self._sync_lock = threading.Lock()
        self._state_lock = threading.Lock()
        self._last_completed_mono: float | None = None
        self._last_publish_result: SnapshotPublishResult | None = None

    @property
    def publisher(self) -> SnapshotPublisher:
        return self._publisher

    @property
    def sync_in_progress(self) -> bool:
        return self._sync_lock.locked()

    def _resolve_cache(self, cache: ContentCache | None = None) -> ContentCache:
        if cache is not None:
            return cache
        if self._cache is not None:
            return self._cache
        return get_content_cache()

    def _current_version_meta(
        self,
        cache: ContentCache,
    ) -> tuple[str | None, str | None, str | None]:
        pub_state = self._publisher.get_state()
        if pub_state is not None:
            return pub_state.version, pub_state.content_hash, pub_state.snapshot_url
        snapshot = cache.get_snapshot()
        if snapshot is not None:
            built, _ = build_public_portfolio_snapshot(snapshot)
            return built.version, built.content_hash, None
        return None, None, None

    def _cooldown_remaining(self, settings: Settings) -> int:
        cooldown = max(0, int(settings.cms_sync_cooldown_seconds))
        if cooldown == 0:
            return 0
        with self._state_lock:
            last_mono = self._last_completed_mono
        if last_mono is None:
            return 0
        elapsed = self._monotonic() - last_mono
        if elapsed >= cooldown:
            return 0
        return max(1, math.ceil(cooldown - elapsed))

    def run_sync_cycle(
        self,
        cache: ContentCache | None = None,
        settings: Settings | None = None,
        *,
        fetch_worksheets: FetchWorksheetsFn | None = None,
        clock: Callable[[], datetime] | None = None,
    ) -> tuple[ContentRefreshResult | None, SnapshotPublishResult | None]:
        """Run one locked CMS refresh + conditional Blob publish; returns (None, None) if busy."""
        if not self._sync_lock.acquire(blocking=False):
            logger.info("CMS sync skipped: another refresh is already in progress")
            return None, None

        resolved_cache = self._resolve_cache(cache)
        resolved_settings = settings or get_settings()
        try:
            refresh_result = self._refresh_runner(
                resolved_cache,
                resolved_settings,
                fetch_worksheets=fetch_worksheets,
                clock=clock,
            )
            publish_result: SnapshotPublishResult | None = None
            if refresh_result.success:
                cms_snapshot = resolved_cache.get_snapshot()
                if cms_snapshot is not None:
                    publish_result = self._publisher.sync_snapshot(
                        cms_snapshot,
                        resolved_settings,
                    )
                with self._state_lock:
                    self._last_completed_mono = self._monotonic()
                    self._last_publish_result = publish_result
            return refresh_result, publish_result
        finally:
            self._sync_lock.release()

    def activate_and_check(
        self,
        *,
        known_version: str | None = None,
        force: bool = False,
        cache: ContentCache | None = None,
        settings: Settings | None = None,
    ) -> CmsActivateResponse:
        """Handle visitor Process B wake-up & CMS synchronization check."""
        resolved_cache = self._resolve_cache(cache)
        resolved_settings = settings or get_settings()
        cleaned_known = (known_version or "").strip() or None

        # 1. If a sync is already running concurrently, return immediately without duplicate work.
        if self._sync_lock.locked():
            version, content_hash, snapshot_url = self._current_version_meta(resolved_cache)
            return CmsActivateResponse(
                backend_ready=resolved_cache.is_ready(),
                cms_checked=False,
                sync_status="in_progress",
                content_changed=bool(
                    cleaned_known and version and cleaned_known != version
                ),
                version=version,
                content_hash=content_hash,
                snapshot_url=snapshot_url,
                cooldown_remaining_seconds=0,
            )

        # 2. Respect cooldown if cache is ready and force was not authorized.
        if not force and resolved_cache.is_ready():
            remaining = self._cooldown_remaining(resolved_settings)
            if remaining > 0:
                version, content_hash, snapshot_url = self._current_version_meta(resolved_cache)
                return CmsActivateResponse(
                    backend_ready=True,
                    cms_checked=True,
                    sync_status="cooldown",
                    content_changed=bool(
                        cleaned_known and version and cleaned_known != version
                    ),
                    version=version,
                    content_hash=content_hash,
                    snapshot_url=snapshot_url,
                    cooldown_remaining_seconds=remaining,
                )

        # 3. Check if Google Sheets CMS is unconfigured (e.g. test/dev without credentials).
        if (
            self._refresh_runner is run_configured_cms_refresh
            and not cms_sheets_configured(resolved_settings)
        ):
            # If cache already holds an injected snapshot (tests/dev), still compute/publish if needed.
            existing_snapshot = resolved_cache.get_snapshot()
            if existing_snapshot is not None and resolved_cache.is_ready():
                pub = self._publisher.sync_snapshot(existing_snapshot, resolved_settings)
                with self._state_lock:
                    self._last_completed_mono = self._monotonic()
                    self._last_publish_result = pub
                version, content_hash, snapshot_url = self._current_version_meta(resolved_cache)
                changed = pub.changed if pub.outcome == "published" else bool(
                    cleaned_known and version and cleaned_known != version
                )
                status = (
                    "published"
                    if pub.outcome == "published"
                    else ("failed" if pub.outcome == "failed" else "unchanged")
                )
                return CmsActivateResponse(
                    backend_ready=True,
                    cms_checked=True,
                    sync_status=status,
                    content_changed=changed,
                    version=version,
                    content_hash=content_hash,
                    snapshot_url=snapshot_url,
                    cooldown_remaining_seconds=0,
                )

            return CmsActivateResponse(
                backend_ready=resolved_cache.is_ready(),
                cms_checked=False,
                sync_status="unconfigured",
                content_changed=False,
                version=None,
                content_hash=None,
                snapshot_url=None,
                cooldown_remaining_seconds=0,
            )

        # 4. Run locked CMS refresh + conditional Blob publish.
        refresh_result, publish_result = self.run_sync_cycle(
            resolved_cache,
            resolved_settings,
        )
        if refresh_result is None:
            version, content_hash, snapshot_url = self._current_version_meta(resolved_cache)
            return CmsActivateResponse(
                backend_ready=resolved_cache.is_ready(),
                cms_checked=False,
                sync_status="in_progress",
                content_changed=bool(
                    cleaned_known and version and cleaned_known != version
                ),
                version=version,
                content_hash=content_hash,
                snapshot_url=snapshot_url,
                cooldown_remaining_seconds=0,
            )

        version, content_hash, snapshot_url = self._current_version_meta(resolved_cache)

        if not refresh_result.success:
            return CmsActivateResponse(
                backend_ready=resolved_cache.is_ready(),
                cms_checked=True,
                sync_status="failed",
                content_changed=False,
                version=version,
                content_hash=content_hash,
                snapshot_url=snapshot_url,
                cooldown_remaining_seconds=0,
            )

        if publish_result is not None and publish_result.outcome == "failed":
            return CmsActivateResponse(
                backend_ready=resolved_cache.is_ready(),
                cms_checked=True,
                sync_status="failed",
                content_changed=bool(
                    cleaned_known and version and cleaned_known != version
                ),
                version=version,
                content_hash=content_hash,
                snapshot_url=snapshot_url,
                cooldown_remaining_seconds=0,
            )

        published_new = bool(
            publish_result is not None and publish_result.outcome == "published"
        )
        version_differs = bool(
            cleaned_known and version and cleaned_known != version
        )
        return CmsActivateResponse(
            backend_ready=resolved_cache.is_ready(),
            cms_checked=True,
            sync_status="published" if published_new else "unchanged",
            content_changed=published_new or version_differs,
            version=version,
            content_hash=content_hash,
            snapshot_url=snapshot_url,
            cooldown_remaining_seconds=0,
        )


_coordinator: CmsSyncCoordinator | None = None
_coordinator_lock = threading.Lock()


def get_cms_sync_coordinator() -> CmsSyncCoordinator:
    global _coordinator
    with _coordinator_lock:
        if _coordinator is None:
            _coordinator = CmsSyncCoordinator()
        return _coordinator


def set_cms_sync_coordinator_for_tests(coordinator: CmsSyncCoordinator | None) -> None:
    global _coordinator
    with _coordinator_lock:
        _coordinator = coordinator
