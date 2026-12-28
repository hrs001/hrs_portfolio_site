"""Pytest defaults — keep local/test runs free of periodic CMS refresh."""

from __future__ import annotations

import os

os.environ.setdefault("CONTENT_SCHEDULER_ENABLED", "false")
# Keep pytest isolated from developer live Contact Writer / CMS .env settings.
os.environ["CONTACT_STORAGE_MODE"] = "memory"

import pytest

from core.content_runtime import reset_content_cache_for_tests


@pytest.fixture(autouse=True)
def _reset_cms_content_cache() -> None:
    from api.v1.cms_snapshot import get_activate_rate_limiter
    from core import deps
    from core.settings import get_settings
    from services.cms_sync_coordinator import set_cms_sync_coordinator_for_tests

    get_settings.cache_clear()
    deps.get_contact_service.cache_clear()
    get_activate_rate_limiter.cache_clear()
    set_cms_sync_coordinator_for_tests(None)
    reset_content_cache_for_tests()
    yield
    get_settings.cache_clear()
    deps.get_contact_service.cache_clear()
    get_activate_rate_limiter.cache_clear()
    set_cms_sync_coordinator_for_tests(None)
    reset_content_cache_for_tests()