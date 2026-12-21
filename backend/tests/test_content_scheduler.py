"""CMS refresh scheduler (Phase 8.3.6)."""

from __future__ import annotations

import threading
import time
from datetime import datetime, timezone
import pytest

from core.content_cache import ContentCache
from core.content_runtime import reset_content_cache_for_tests
from core.settings import Settings
from services.content_refresh import ContentRefreshResult
from services.content_scheduler import (
    CmsRefreshScheduler,
    FakeSchedulerBackend,
    reset_cms_refresh_scheduler_for_tests,
    scheduler_should_run,
    start_cms_refresh_scheduler,
)
from tests.test_content_pipeline import _minimal_valid_workbook
from services.content_pipeline import run_content_pipeline


@pytest.fixture(autouse=True)
def _reset_scheduler_singleton() -> None:
    reset_cms_refresh_scheduler_for_tests()
    reset_content_cache_for_tests()
    yield
    reset_cms_refresh_scheduler_for_tests()
    reset_content_cache_for_tests()


def _settings(**overrides: object) -> Settings:
    base = {
        "content_refresh_interval_seconds": 60,
        "content_scheduler_enabled": True,
        "content_scheduler_leader": True,
    }
    base.update(overrides)
    return Settings(**base)


def test_scheduler_should_run_requires_enabled_and_leader() -> None:
    assert scheduler_should_run(_settings()) is True
    assert scheduler_should_run(_settings(content_scheduler_enabled=False)) is False
    assert scheduler_should_run(_settings(content_scheduler_leader=False)) is False


def test_scheduler_disabled_does_not_start() -> None:
    cache = ContentCache()
    scheduler = CmsRefreshScheduler(
        cache=cache,
        settings=_settings(content_scheduler_enabled=False),
        backend=FakeSchedulerBackend(),
    )
    result = scheduler.start_periodic()
    assert result.started is False


def test_scheduler_leader_starts_with_fake_backend() -> None:
    cache = ContentCache()
    backend = FakeSchedulerBackend()
    scheduler = CmsRefreshScheduler(
        cache=cache,
        settings=_settings(),
        backend=backend,
        fetch_worksheets=lambda: _minimal_valid_workbook(),
        refresh_runner=lambda c, s, **kw: _mock_refresh_success(c),
    )
    started = scheduler.start_periodic()
    assert started.started is True
    assert backend.started is True
    assert len(backend.jobs) == 1
    assert backend.jobs[0]["seconds"] == 60
    assert backend.jobs[0]["max_instances"] == 1
    scheduler.shutdown()


def test_non_leader_does_not_create_process_scheduler() -> None:
    cache = ContentCache()
    handle = start_cms_refresh_scheduler(
        cache=cache,
        settings=_settings(content_scheduler_leader=False),
        backend=FakeSchedulerBackend(),
    )
    assert handle is None


def test_no_overlapping_refresh_executions() -> None:
    cache = ContentCache()
    gate = threading.Event()
    calls: list[int] = []

    def slow_refresh(c: ContentCache, s: Settings, **_: object) -> ContentRefreshResult:
        calls.append(1)
        gate.wait(timeout=2.0)
        return ContentRefreshResult(
            success=True,
            cache_ready=True,
            snapshot_replaced=True,
            error=None,
            pipeline_ran=True,
            pipeline_ok=True,
            pipeline_issue_count=0,
            duration_ms=1.0,
            attempted_at=datetime.now(timezone.utc),
        )

    scheduler = CmsRefreshScheduler(
        cache=cache,
        settings=_settings(content_scheduler_enabled=False),
        refresh_runner=slow_refresh,
    )

    first = threading.Thread(target=scheduler.run_refresh)
    second = threading.Thread(target=scheduler.run_refresh)
    first.start()
    time.sleep(0.05)
    second.start()
    gate.set()
    first.join(timeout=2.0)
    second.join(timeout=2.0)
    assert len(calls) == 1


def test_clean_scheduler_shutdown() -> None:
    backend = FakeSchedulerBackend()
    cache = ContentCache()
    scheduler = CmsRefreshScheduler(
        cache=cache,
        settings=_settings(),
        backend=backend,
        fetch_worksheets=lambda: _minimal_valid_workbook(),
        refresh_runner=lambda c, s, **kw: _mock_refresh_success(c),
    )
    scheduler.start_periodic()
    scheduler.shutdown(wait=True)
    assert backend.shutdown_called is True


def test_no_duplicate_scheduler_singleton() -> None:
    cache = ContentCache()
    first = start_cms_refresh_scheduler(
        cache=cache,
        settings=_settings(),
        backend=FakeSchedulerBackend(),
    )
    second = start_cms_refresh_scheduler(
        cache=cache,
        settings=_settings(),
        backend=FakeSchedulerBackend(),
    )
    assert first is second


def _mock_refresh_success(cache: ContentCache) -> ContentRefreshResult:
    pipeline = run_content_pipeline(_minimal_valid_workbook())
    assert pipeline.ok and pipeline.snapshot
    cache.publish_snapshot(
        pipeline.snapshot,
        attempted_at=datetime(2026, 1, 1, tzinfo=timezone.utc),
        duration_ms=1.0,
    )
    return ContentRefreshResult(
        success=True,
        cache_ready=True,
        snapshot_replaced=True,
        error=None,
        pipeline_ran=True,
        pipeline_ok=True,
        pipeline_issue_count=0,
        duration_ms=1.0,
        attempted_at=datetime(2026, 1, 1, tzinfo=timezone.utc),
    )