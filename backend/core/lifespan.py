"""FastAPI lifespan: initial CMS refresh and optional periodic scheduler."""

from __future__ import annotations

from contextlib import asynccontextmanager
from collections.abc import AsyncIterator, Callable

from fastapi import FastAPI

from core.content_cache import ContentCache
from core.content_runtime import get_content_cache
from core.settings import Settings, get_settings
from services.cms_sync_coordinator import get_cms_sync_coordinator
from services.content_refresh import ContentRefreshResult, run_configured_cms_refresh
from services.content_scheduler import (
    CmsRefreshScheduler,
    reset_cms_refresh_scheduler_for_tests,
    scheduler_should_run,
    shutdown_cms_refresh_scheduler,
    start_cms_refresh_scheduler,
)


@asynccontextmanager
async def cms_cache_lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Startup refresh, optional scheduler; clean shutdown."""
    settings = get_settings()
    cache = get_content_cache()
    coordinator = get_cms_sync_coordinator()

    coordinator.run_sync_cycle(cache, settings)

    scheduler: CmsRefreshScheduler | None = None
    if scheduler_should_run(settings):
        scheduler = start_cms_refresh_scheduler(cache=cache, settings=settings)
        if scheduler is not None:
            scheduler.start_periodic()

    app.state.content_cache = cache
    app.state.cms_refresh_scheduler = scheduler

    try:
        yield
    finally:
        shutdown_cms_refresh_scheduler(wait=True)


def create_cms_lifespan(
    *,
    settings_factory: Callable[[], Settings] | None = None,
    cache_factory: Callable[[], ContentCache] | None = None,
    refresh_runner: Callable[..., ContentRefreshResult] | None = None,
    scheduler_starter: Callable[..., CmsRefreshScheduler | None] | None = None,
):
    """Build a lifespan context manager with injectable dependencies (tests)."""

    @asynccontextmanager
    async def _lifespan(app: FastAPI) -> AsyncIterator[None]:
        settings = settings_factory() if settings_factory else get_settings()
        cache = cache_factory() if cache_factory else get_content_cache()
        runner = refresh_runner or run_configured_cms_refresh
        starter = scheduler_starter or start_cms_refresh_scheduler

        runner(cache, settings)

        scheduler: CmsRefreshScheduler | None = None
        if scheduler_should_run(settings):
            scheduler = starter(cache=cache, settings=settings)
            if scheduler is not None:
                scheduler.start_periodic()

        app.state.content_cache = cache
        app.state.cms_refresh_scheduler = scheduler

        try:
            yield
        finally:
            shutdown_cms_refresh_scheduler(wait=True)
            reset_cms_refresh_scheduler_for_tests()

    return _lifespan