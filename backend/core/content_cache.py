"""Thread-safe in-memory last-known-good CMS content cache."""

from __future__ import annotations

import threading
from dataclasses import dataclass
from datetime import datetime, timezone

from schemas.cms_content import CmsContentSnapshot


@dataclass(frozen=True)
class ContentCacheStatus:
    """Observability surface for refresh jobs and future health checks."""

    ready: bool
    last_refresh_attempt_at: datetime | None
    last_refresh_success_at: datetime | None
    last_refresh_succeeded: bool | None
    last_error: str | None
    last_duration_ms: float | None
    pipeline_issue_count: int | None


@dataclass(frozen=True)
class _CacheState:
    snapshot: CmsContentSnapshot | None
    ready: bool
    last_refresh_attempt_at: datetime | None
    last_refresh_success_at: datetime | None
    last_refresh_succeeded: bool | None
    last_error: str | None
    last_duration_ms: float | None
    pipeline_issue_count: int | None


class ContentCache:
    """Stores a validated ``CmsContentSnapshot`` with atomic replacement."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._state = _CacheState(
            snapshot=None,
            ready=False,
            last_refresh_attempt_at=None,
            last_refresh_success_at=None,
            last_refresh_succeeded=None,
            last_error=None,
            last_duration_ms=None,
            pipeline_issue_count=None,
        )

    def get_snapshot(self) -> CmsContentSnapshot | None:
        with self._lock:
            return self._state.snapshot

    def is_ready(self) -> bool:
        with self._lock:
            return self._state.ready

    def get_status(self) -> ContentCacheStatus:
        with self._lock:
            state = self._state
            return ContentCacheStatus(
                ready=state.ready,
                last_refresh_attempt_at=state.last_refresh_attempt_at,
                last_refresh_success_at=state.last_refresh_success_at,
                last_refresh_succeeded=state.last_refresh_succeeded,
                last_error=state.last_error,
                last_duration_ms=state.last_duration_ms,
                pipeline_issue_count=state.pipeline_issue_count,
            )

    def read(self) -> tuple[CmsContentSnapshot | None, ContentCacheStatus]:
        with self._lock:
            state = self._state
            status = ContentCacheStatus(
                ready=state.ready,
                last_refresh_attempt_at=state.last_refresh_attempt_at,
                last_refresh_success_at=state.last_refresh_success_at,
                last_refresh_succeeded=state.last_refresh_succeeded,
                last_error=state.last_error,
                last_duration_ms=state.last_duration_ms,
                pipeline_issue_count=state.pipeline_issue_count,
            )
            return state.snapshot, status

    def publish_snapshot(
        self,
        snapshot: CmsContentSnapshot,
        *,
        attempted_at: datetime,
        duration_ms: float,
        pipeline_issue_count: int = 0,
    ) -> None:
        """Atomically replace the cached snapshot after successful validation."""
        if attempted_at.tzinfo is None:
            attempted_at = attempted_at.replace(tzinfo=timezone.utc)
        with self._lock:
            self._state = _CacheState(
                snapshot=snapshot,
                ready=True,
                last_refresh_attempt_at=attempted_at,
                last_refresh_success_at=attempted_at,
                last_refresh_succeeded=True,
                last_error=None,
                last_duration_ms=duration_ms,
                pipeline_issue_count=pipeline_issue_count,
            )

    def record_failed_attempt(
        self,
        *,
        attempted_at: datetime,
        duration_ms: float,
        error_message: str,
        pipeline_issue_count: int | None = None,
    ) -> None:
        """Record a failed refresh without altering the last-known-good snapshot."""
        if attempted_at.tzinfo is None:
            attempted_at = attempted_at.replace(tzinfo=timezone.utc)
        safe_error = error_message.strip() or "Content refresh failed"
        with self._lock:
            previous = self._state
            self._state = _CacheState(
                snapshot=previous.snapshot,
                ready=previous.ready,
                last_refresh_attempt_at=attempted_at,
                last_refresh_success_at=previous.last_refresh_success_at,
                last_refresh_succeeded=False,
                last_error=safe_error,
                last_duration_ms=duration_ms,
                pipeline_issue_count=pipeline_issue_count,
            )