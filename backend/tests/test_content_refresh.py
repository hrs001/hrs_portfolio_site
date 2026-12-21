"""Content refresh orchestration (Phase 8.3.5)."""

from __future__ import annotations

from datetime import datetime, timezone

from core.content_cache import ContentCache
from integrations.google_sheets_cms import CmsWorksheetData
from services.cms_row_io import ContentPipelineIssue, IssueSeverity
from services.content_pipeline import ContentPipelineResult
from services.cms_workbook_spec import CMS_REQUIRED_HEADERS
from services.content_refresh import (
    refresh_content_cache,
    sanitize_refresh_error,
    summarize_pipeline_failure,
)
from tests.test_content_pipeline import _minimal_valid_workbook, empty_workbook, ws
from services.content_pipeline import run_content_pipeline


FIXED_NOW = datetime(2026, 3, 15, 10, 30, 0, tzinfo=timezone.utc)


def _successful_pipeline(workbooks: dict[str, CmsWorksheetData]) -> ContentPipelineResult:
    return run_content_pipeline(workbooks)


def test_refresh_success_first_populates_cache() -> None:
    cache = ContentCache()
    raw = _minimal_valid_workbook()

    result = refresh_content_cache(
        cache,
        lambda: raw,
        run_pipeline=_successful_pipeline,
        clock=lambda: FIXED_NOW,
    )

    assert result.success is True
    assert result.cache_ready is True
    assert result.snapshot_replaced is True
    assert result.pipeline_ok is True
    assert cache.is_ready()
    assert cache.get_snapshot() is not None
    assert cache.get_status().last_refresh_success_at == FIXED_NOW
    assert result.duration_ms >= 0


def test_refresh_success_replaces_existing_snapshot() -> None:
    cache = ContentCache()
    raw = _minimal_valid_workbook()
    first = refresh_content_cache(cache, lambda: raw, run_pipeline=_successful_pipeline)
    assert first.success is True

    updated = _minimal_valid_workbook()
    updated["site_config"] = ws(
        CMS_REQUIRED_HEADERS["site_config"],
        ("header_brand_name", "New Brand", "SHOW"),
    )

    second = refresh_content_cache(cache, lambda: updated, run_pipeline=_successful_pipeline)
    assert second.success is True
    assert second.snapshot_replaced is True
    assert cache.get_snapshot().navigation.brand_name == "New Brand"


def test_failed_fetch_without_cache_stays_not_ready() -> None:
    cache = ContentCache()

    def boom() -> dict[str, CmsWorksheetData]:
        raise RuntimeError("Failed opening ~/.config/hrs-portfolio/hrs-cms-reader.json")

    result = refresh_content_cache(cache, boom, clock=lambda: FIXED_NOW)

    assert result.success is False
    assert result.cache_ready is False
    assert cache.get_snapshot() is None
    assert result.error == "Google Sheets fetch failed"
    status = cache.get_status()
    assert status.last_refresh_succeeded is False
    assert status.last_error == "Google Sheets fetch failed"


def test_failed_fetch_with_existing_cache_preserves_lkg() -> None:
    cache = ContentCache()
    raw = _minimal_valid_workbook()
    refresh_content_cache(cache, lambda: raw, run_pipeline=_successful_pipeline)
    prior = cache.get_snapshot()

    def boom() -> dict[str, CmsWorksheetData]:
        raise RuntimeError("network down")

    result = refresh_content_cache(cache, boom, clock=lambda: FIXED_NOW)

    assert result.success is False
    assert result.cache_ready is True
    assert cache.get_snapshot() is prior


def test_failed_pipeline_with_empty_cache() -> None:
    cache = ContentCache()
    broken = _minimal_valid_workbook()
    del broken["skills"]

    result = refresh_content_cache(
        cache,
        lambda: broken,
        run_pipeline=_successful_pipeline,
        clock=lambda: FIXED_NOW,
    )

    assert result.success is False
    assert result.cache_ready is False
    assert result.pipeline_ok is False
    assert cache.get_snapshot() is None


def test_failed_pipeline_with_existing_cache_preserves_lkg() -> None:
    cache = ContentCache()
    good = _minimal_valid_workbook()
    refresh_content_cache(cache, lambda: good, run_pipeline=_successful_pipeline)
    prior = cache.get_snapshot()

    broken = _minimal_valid_workbook()
    del broken["skills"]
    result = refresh_content_cache(
        cache,
        lambda: broken,
        run_pipeline=_successful_pipeline,
        clock=lambda: FIXED_NOW,
    )

    assert result.success is False
    assert result.cache_ready is True
    assert cache.get_snapshot() is prior


def test_sanitize_refresh_error_strips_credential_paths() -> None:
    err = RuntimeError("Cannot read /Users/me/.config/hrs-portfolio/hrs-cms-reader.json")
    assert sanitize_refresh_error(err) == "Google Sheets fetch failed"


def test_summarize_pipeline_failure_uses_fatal_issue() -> None:
    result = ContentPipelineResult(
        ok=False,
        snapshot=None,
        issues=[
            ContentPipelineIssue(
                severity=IssueSeverity.FATAL,
                worksheet="skills",
                row_number=1,
                field="sort_order",
                code="missing_required_header",
                message="missing",
            )
        ],
    )
    assert "skills" in summarize_pipeline_failure(result)


def test_metadata_recorded_on_failure() -> None:
    cache = ContentCache()

    def fail_pipeline(_: dict[str, CmsWorksheetData]) -> ContentPipelineResult:
        return ContentPipelineResult(ok=False, snapshot=None, issues=[])

    result = refresh_content_cache(
        cache,
        lambda: empty_workbook(),
        run_pipeline=fail_pipeline,
        clock=lambda: FIXED_NOW,
    )
    status = cache.get_status()
    assert status.last_refresh_attempt_at == FIXED_NOW
    assert status.last_refresh_succeeded is False
    assert result.duration_ms >= 0