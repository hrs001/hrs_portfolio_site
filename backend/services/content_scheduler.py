"""Periodic CMS cache refresh (APScheduler) with overlap protection."""

from __future__ import annotations

import logging
import threading
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Protocol

from core.content_cache import ContentCache
from core.settings import Settings
from services.content_refresh import (
    ContentRefreshResult,
    FetchWorksheetsFn,
    run_configured_cms_refresh,
)

logger = logging.getLogger(__name__)

_scheduler_instance: CmsRefreshScheduler | None = None
_scheduler_lock = threading.Lock()


class _SchedulerBackend(Protocol):
    def add_interval_job(
        self,
        func: Callable[[], None],
        *,
        seconds: int,
        max_instances: int,
    ) -> None: ...

    def start(self) -> None: ...

    def shutdown(self, *, wait: bool) -> None: ...


@dataclass
class SchedulerStartResult:
    started: bool
    reason: str | None = None


def scheduler_should_run(settings: Settings) -> bool:
    return settings.content_scheduler_enabled and settings.content_scheduler_leader


class CmsRefreshScheduler:
    """Single process scheduler wrapper around ``run_configured_cms_refresh``."""

    def __init__(
        self,
        *,
        cache: ContentCache,
        settings: Settings,
        backend: _SchedulerBackend | None = None,
        fetch_worksheets: FetchWorksheetsFn | None = None,
        refresh_runner: Callable[..., ContentRefreshResult] | None = None,
        clock: Callable[[], datetime] | None = None,
    ) -> None:
        self._cache = cache
        self._settings = settings
        self._backend = backend
        self._fetch_worksheets = fetch_worksheets
        self._refresh_runner = refresh_runner or run_configured_cms_refresh
        self._clock = clock
        self._refresh_lock = threading.Lock()
        self._running = False

    def run_refresh(self) -> ContentRefreshResult | None:
        """Execute one refresh; return None if another refresh is already running."""
        if not self._refresh_lock.acquire(blocking=False):
            logger.info("CMS refresh skipped: already in progress")
            return None
        self._running = True
        try:
            if self._refresh_runner is run_configured_cms_refresh:
                from services.cms_sync_coordinator import get_cms_sync_coordinator

                result, _pub = get_cms_sync_coordinator().run_sync_cycle(
                    self._cache,
                    self._settings,
                    fetch_worksheets=self._fetch_worksheets,
                    clock=self._clock,
                )
                if result is None:
                    return None
            else:
                result = self._refresh_runner(
                    self._cache,
                    self._settings,
                    fetch_worksheets=self._fetch_worksheets,
                    clock=self._clock,
                )
            if result.success:
                logger.info("CMS refresh succeeded in %.1f ms", result.duration_ms)
            else:
                logger.warning("CMS refresh failed: %s", result.error)
            return result
        finally:
            self._running = False
            self._refresh_lock.release()

    def _scheduled_tick(self) -> None:
        self.run_refresh()

    def start_periodic(self) -> SchedulerStartResult:
        if not scheduler_should_run(self._settings):
            return SchedulerStartResult(
                started=False,
                reason="scheduler disabled or non-leader",
            )
        if self._backend is None:
            backend = _create_apscheduler_backend()
            if backend is None:
                return SchedulerStartResult(
                    started=False,
                    reason="APScheduler is not installed",
                )
            self._backend = backend
        interval = max(1, int(self._settings.content_refresh_interval_seconds))
        self._backend.add_interval_job(
            self._scheduled_tick,
            seconds=interval,
            max_instances=1,
        )
        self._backend.start()
        logger.info("CMS refresh scheduler started (interval=%ss)", interval)
        return SchedulerStartResult(started=True)

    def shutdown(self, *, wait: bool = True) -> None:
        if self._backend is not None:
            self._backend.shutdown(wait=wait)
            self._backend = None
            logger.info("CMS refresh scheduler stopped")

    @property
    def refresh_in_progress(self) -> bool:
        return self._running


def get_cms_refresh_scheduler() -> CmsRefreshScheduler | None:
    with _scheduler_lock:
        return _scheduler_instance


def start_cms_refresh_scheduler(
    *,
    cache: ContentCache,
    settings: Settings,
    fetch_worksheets: FetchWorksheetsFn | None = None,
    backend: _SchedulerBackend | None = None,
    refresh_runner: Callable[..., ContentRefreshResult] | None = None,
    clock: Callable[[], datetime] | None = None,
) -> CmsRefreshScheduler | None:
    """Create the process singleton scheduler (if eligible) and start periodic jobs."""
    global _scheduler_instance
    with _scheduler_lock:
        if _scheduler_instance is not None:
            return _scheduler_instance
        if not scheduler_should_run(settings):
            return None
        _scheduler_instance = CmsRefreshScheduler(
            cache=cache,
            settings=settings,
            backend=backend,
            fetch_worksheets=fetch_worksheets,
            refresh_runner=refresh_runner,
            clock=clock,
        )
        return _scheduler_instance


def shutdown_cms_refresh_scheduler(*, wait: bool = True) -> None:
    global _scheduler_instance
    with _scheduler_lock:
        if _scheduler_instance is None:
            return
        _scheduler_instance.shutdown(wait=wait)
        _scheduler_instance = None


def reset_cms_refresh_scheduler_for_tests() -> None:
    global _scheduler_instance
    with _scheduler_lock:
        if _scheduler_instance is not None:
            _scheduler_instance.shutdown(wait=False)
        _scheduler_instance = None


def _create_apscheduler_backend() -> _SchedulerBackend | None:
    try:
        from apscheduler.schedulers.background import BackgroundScheduler
    except ImportError:
        return None

    class _ApSchedulerBackend:
        def __init__(self) -> None:
            self._scheduler = BackgroundScheduler()

        def add_interval_job(
            self,
            func: Callable[[], None],
            *,
            seconds: int,
            max_instances: int,
        ) -> None:
            self._scheduler.add_job(
                func,
                trigger="interval",
                seconds=seconds,
                max_instances=max_instances,
                coalesce=True,
            )

        def start(self) -> None:
            self._scheduler.start()

        def shutdown(self, *, wait: bool) -> None:
            self._scheduler.shutdown(wait=wait)

    return _ApSchedulerBackend()


class FakeSchedulerBackend:
    """Test double for interval registration without APScheduler."""

    def __init__(self) -> None:
        self.jobs: list[dict[str, Any]] = []
        self.started = False
        self.shutdown_called = False

    def add_interval_job(
        self,
        func: Callable[[], None],
        *,
        seconds: int,
        max_instances: int,
    ) -> None:
        self.jobs.append(
            {
                "func": func,
                "seconds": seconds,
                "max_instances": max_instances,
            }
        )

    def start(self) -> None:
        self.started = True

    def shutdown(self, *, wait: bool) -> None:
        self.shutdown_called = True