"""Helpers for CMS cache-backed API tests."""

from __future__ import annotations

from datetime import datetime, timezone

from core.content_runtime import get_content_cache, reset_content_cache_for_tests
from schemas.cms_content import CmsContentSnapshot
from schemas.projects import ProjectRecord
from services.content_pipeline import run_content_pipeline
from tests.test_content_pipeline import _minimal_valid_workbook


def pipeline_snapshot() -> CmsContentSnapshot:
    result = run_content_pipeline(_minimal_valid_workbook())
    assert result.ok and result.snapshot is not None
    return result.snapshot


def publish_snapshot(snapshot: CmsContentSnapshot) -> None:
    cache = get_content_cache()
    cache.publish_snapshot(
        snapshot,
        attempted_at=datetime(2026, 3, 15, 12, 0, 0, tzinfo=timezone.utc),
        duration_ms=1.0,
    )


def publish_minimal_cms_cache() -> CmsContentSnapshot:
    snapshot = pipeline_snapshot()
    publish_snapshot(snapshot)
    return snapshot


def snapshot_with_projects(records: list[ProjectRecord]) -> CmsContentSnapshot:
    base = pipeline_snapshot()
    return base.model_copy(update={"projects": records})


def snapshot_with_sections(**section_flags: bool) -> CmsContentSnapshot:
    base = pipeline_snapshot()
    visibility = base.section_visibility.model_copy(update=section_flags)
    return base.model_copy(update={"section_visibility": visibility})


def reset_cms_cache() -> None:
    reset_content_cache_for_tests()