"""FastAPI lifespan CMS integration (Phase 8.3.6)."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.testclient import TestClient

from core.app import create_app
from core.content_cache import ContentCache
from core.content_runtime import reset_content_cache_for_tests
from core.lifespan import create_cms_lifespan
from core.settings import Settings
from services.content_refresh import ContentRefreshResult, run_configured_cms_refresh
from services.content_scheduler import (
    CmsRefreshScheduler,
    FakeSchedulerBackend,
    reset_cms_refresh_scheduler_for_tests,
)


def test_lifespan_initial_success_makes_cache_ready() -> None:
    reset_content_cache_for_tests()
    reset_cms_refresh_scheduler_for_tests()
    cache = ContentCache()

    def refresh_ok(c, s, **_: object) -> ContentRefreshResult:
        from tests.test_content_pipeline import _minimal_valid_workbook
        from services.content_pipeline import run_content_pipeline

        pipeline = run_content_pipeline(_minimal_valid_workbook())
        assert pipeline.snapshot
        c.publish_snapshot(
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

    lifespan = create_cms_lifespan(
        settings_factory=lambda: Settings(content_scheduler_enabled=False),
        cache_factory=lambda: cache,
        refresh_runner=refresh_ok,
    )
    app = create_app(lifespan=lifespan)
    with TestClient(app) as client:
        assert client.get("/api/v1/health").status_code == 200
        assert cache.is_ready() is True


def test_lifespan_initial_failure_does_not_crash() -> None:
    reset_content_cache_for_tests()
    cache = ContentCache()

    def refresh_fail(c, s, **_: object) -> ContentRefreshResult:
        c.record_failed_attempt(
            attempted_at=datetime(2026, 1, 1, tzinfo=timezone.utc),
            duration_ms=1.0,
            error_message="simulated failure",
        )
        return ContentRefreshResult(
            success=False,
            cache_ready=False,
            snapshot_replaced=False,
            error="simulated failure",
            pipeline_ran=False,
            pipeline_ok=None,
            pipeline_issue_count=0,
            duration_ms=1.0,
            attempted_at=datetime(2026, 1, 1, tzinfo=timezone.utc),
        )

    lifespan = create_cms_lifespan(
        settings_factory=lambda: Settings(content_scheduler_enabled=False),
        cache_factory=lambda: cache,
        refresh_runner=refresh_fail,
    )
    app = create_app(lifespan=lifespan)
    with TestClient(app) as client:
        assert client.get("/api/v1/health").status_code == 200
        assert cache.is_ready() is False


def test_lifespan_starts_scheduler_when_leader() -> None:
    reset_content_cache_for_tests()
    reset_cms_refresh_scheduler_for_tests()
    cache = ContentCache()
    backend = FakeSchedulerBackend()
    started: list[CmsRefreshScheduler] = []

    def starter(**kwargs: object) -> CmsRefreshScheduler:
        settings = kwargs.get("settings")
        assert isinstance(settings, Settings)
        scheduler = CmsRefreshScheduler(
            cache=cache,
            settings=settings,
            backend=backend,
            refresh_runner=lambda c, s, **kw: run_configured_cms_refresh(c, s),
        )
        started.append(scheduler)
        return scheduler

    lifespan = create_cms_lifespan(
        settings_factory=lambda: Settings(
            content_scheduler_enabled=True,
            content_scheduler_leader=True,
            content_refresh_interval_seconds=45,
        ),
        cache_factory=lambda: cache,
        scheduler_starter=starter,
    )
    app = create_app(lifespan=lifespan)
    with TestClient(app):
        assert backend.started is True
        assert backend.jobs[0]["seconds"] == 45


def test_missing_cms_config_records_safe_error() -> None:
    reset_content_cache_for_tests()
    cache = ContentCache()
    lifespan = create_cms_lifespan(
        settings_factory=lambda: Settings(
            google_spreadsheet_id=None,
            content_scheduler_enabled=False,
        ),
        cache_factory=lambda: cache,
    )
    app = FastAPI(lifespan=lifespan)
    with TestClient(app):
        assert cache.is_ready() is False
        assert "not configured" in (cache.get_status().last_error or "").lower()