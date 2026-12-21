"""Orchestrate CMS fetch → pipeline → content cache (no scheduler)."""

from __future__ import annotations

import re
import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

from core.content_cache import ContentCache
from core.settings import Settings
from integrations.google_sheets_cms import CmsWorksheetData
from services.content_pipeline import ContentPipelineResult, run_content_pipeline

FetchWorksheetsFn = Callable[[], dict[str, CmsWorksheetData]]
RunPipelineFn = Callable[[dict[str, CmsWorksheetData]], ContentPipelineResult]

_CREDENTIAL_PATH_RE = re.compile(
    r"(\.config/[^\s]+\.json|/[^\s]*service[_-]?account[^\s]*\.json)",
    re.IGNORECASE,
)
@dataclass(frozen=True)
class ContentRefreshResult:
    success: bool
    cache_ready: bool
    snapshot_replaced: bool
    error: str | None
    pipeline_ran: bool
    pipeline_ok: bool | None
    pipeline_issue_count: int
    duration_ms: float
    attempted_at: datetime


def sanitize_refresh_error(exc: BaseException) -> str:
    """Strip credential paths and bulky upstream payloads from user-visible errors."""
    message = str(exc).strip() or exc.__class__.__name__
    if _CREDENTIAL_PATH_RE.search(message):
        return "Google Sheets fetch failed"
    if "credentials" in message.lower() and ".json" in message.lower():
        return "Google Sheets authentication failed"
    if len(message) > 300:
        message = message[:297] + "..."
    return message


def summarize_pipeline_failure(result: ContentPipelineResult) -> str:
    fatal = result.fatal_issues
    if fatal:
        first = fatal[0]
        return (
            f"CMS validation failed ({first.code} on worksheet {first.worksheet!r})"
        )
    return "CMS validation failed"


def refresh_content_cache(
    cache: ContentCache,
    fetch_worksheets: FetchWorksheetsFn,
    *,
    run_pipeline: RunPipelineFn = run_content_pipeline,
    clock: Callable[[], datetime] | None = None,
) -> ContentRefreshResult:
    """Fetch Sheets data, validate through the pipeline, and publish or preserve LKG."""
    started = time.perf_counter()
    attempted_at = clock() if clock else datetime.now(timezone.utc)
    pipeline_ran = False
    pipeline_ok: bool | None = None
    issue_count = 0

    try:
        worksheets = fetch_worksheets()
    except Exception as exc:
        duration_ms = (time.perf_counter() - started) * 1000
        error = sanitize_refresh_error(exc)
        cache.record_failed_attempt(
            attempted_at=attempted_at,
            duration_ms=duration_ms,
            error_message=error,
        )
        return ContentRefreshResult(
            success=False,
            cache_ready=cache.is_ready(),
            snapshot_replaced=False,
            error=error,
            pipeline_ran=False,
            pipeline_ok=None,
            pipeline_issue_count=0,
            duration_ms=duration_ms,
            attempted_at=attempted_at,
        )

    pipeline_ran = True
    pipeline_result = run_pipeline(worksheets)
    pipeline_ok = pipeline_result.ok
    issue_count = len(pipeline_result.issues)
    duration_ms = (time.perf_counter() - started) * 1000

    if not pipeline_result.ok or pipeline_result.snapshot is None:
        error = summarize_pipeline_failure(pipeline_result)
        cache.record_failed_attempt(
            attempted_at=attempted_at,
            duration_ms=duration_ms,
            error_message=error,
            pipeline_issue_count=issue_count,
        )
        return ContentRefreshResult(
            success=False,
            cache_ready=cache.is_ready(),
            snapshot_replaced=False,
            error=error,
            pipeline_ran=True,
            pipeline_ok=False,
            pipeline_issue_count=issue_count,
            duration_ms=duration_ms,
            attempted_at=attempted_at,
        )

    cache.publish_snapshot(
        pipeline_result.snapshot,
        attempted_at=attempted_at,
        duration_ms=duration_ms,
        pipeline_issue_count=issue_count,
    )
    return ContentRefreshResult(
        success=True,
        cache_ready=True,
        snapshot_replaced=True,
        error=None,
        pipeline_ran=True,
        pipeline_ok=True,
        pipeline_issue_count=issue_count,
        duration_ms=duration_ms,
        attempted_at=attempted_at,
    )


def cms_sheets_configured(settings: Settings) -> bool:
    return bool(
        settings.google_spreadsheet_id
        and str(settings.google_spreadsheet_id).strip()
        and settings.google_service_account_credentials_path
        and str(settings.google_service_account_credentials_path).strip()
    )


def run_configured_cms_refresh(
    cache: ContentCache,
    settings: Settings,
    *,
    fetch_worksheets: FetchWorksheetsFn | None = None,
    run_pipeline: RunPipelineFn = run_content_pipeline,
    clock: Callable[[], datetime] | None = None,
) -> ContentRefreshResult:
    """Run a refresh using env CMS settings, or record a safe skip when unconfigured."""
    if fetch_worksheets is None:
        if not cms_sheets_configured(settings):
            started = time.perf_counter()
            attempted_at = clock() if clock else datetime.now(timezone.utc)
            duration_ms = (time.perf_counter() - started) * 1000
            message = "CMS refresh skipped: Google Sheets is not configured"
            cache.record_failed_attempt(
                attempted_at=attempted_at,
                duration_ms=duration_ms,
                error_message=message,
            )
            return ContentRefreshResult(
                success=False,
                cache_ready=cache.is_ready(),
                snapshot_replaced=False,
                error=message,
                pipeline_ran=False,
                pipeline_ok=None,
                pipeline_issue_count=0,
                duration_ms=duration_ms,
                attempted_at=attempted_at,
            )
        fetch_worksheets = build_google_sheets_fetcher(
            spreadsheet_id=str(settings.google_spreadsheet_id).strip(),
            credentials_path=str(settings.google_service_account_credentials_path).strip(),
        )
    return refresh_content_cache(
        cache,
        fetch_worksheets,
        run_pipeline=run_pipeline,
        clock=clock,
    )


def build_google_sheets_fetcher(
    *,
    spreadsheet_id: str,
    credentials_path: str,
    client_factory: Callable[..., Any] | None = None,
) -> FetchWorksheetsFn:
    """Production fetch helper; inject ``client_factory`` in tests."""
    from integrations.google_sheets_cms import GoogleSheetsCmsClient

    def _fetch() -> dict[str, CmsWorksheetData]:
        factory = client_factory or GoogleSheetsCmsClient
        client = factory(
            spreadsheet_id=spreadsheet_id,
            credentials_path=credentials_path,
        )
        return client.fetch_all_worksheets()

    return _fetch