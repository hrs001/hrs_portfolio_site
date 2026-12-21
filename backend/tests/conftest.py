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
    from core import deps
    from core.settings import get_settings

    get_settings.cache_clear()
    deps.get_contact_service.cache_clear()
    reset_content_cache_for_tests()
    yield
    get_settings.cache_clear()
    deps.get_contact_service.cache_clear()
    reset_content_cache_for_tests()