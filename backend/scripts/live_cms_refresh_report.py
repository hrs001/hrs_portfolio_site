"""One-shot live CMS fetch + pipeline + cache publish (summary JSON to stdout)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from core.content_runtime import get_content_cache
from core.settings import get_settings
from integrations.google_sheets_cms import CMS_WORKSHEET_NAMES, GoogleSheetsCmsClient
from services.content_refresh import cms_sheets_configured, run_configured_cms_refresh


def main() -> int:
    settings = get_settings()
    cred_path = settings.google_service_account_credentials_path or ""
    summary: dict[str, object] = {
        "spreadsheet_id": (settings.google_spreadsheet_id or "").strip(),
        "credentials_path": str(Path(cred_path).expanduser()) if cred_path else None,
        "credentials_readable": bool(cred_path and Path(cred_path).expanduser().is_file()),
        "cms_configured": cms_sheets_configured(settings),
        "contact_spreadsheet_id": settings.contact_spreadsheet_id,
        "contact_credentials_path": settings.contact_service_account_credentials_path,
        "contact_storage_mode": settings.contact_storage_mode,
    }

    if not summary["cms_configured"]:
        print(json.dumps({**summary, "error": "CMS not configured"}, indent=2))
        return 2

    client = GoogleSheetsCmsClient(
        spreadsheet_id=str(settings.google_spreadsheet_id).strip(),
        credentials_path=str(Path(cred_path).expanduser()),
    )
    worksheets = client.fetch_all_worksheets()
    summary["worksheets_fetched"] = len(worksheets)
    summary["worksheet_names"] = sorted(worksheets.keys())
    missing_tabs = [name for name in CMS_WORKSHEET_NAMES if name not in worksheets]
    summary["missing_expected_tabs"] = missing_tabs

    cache = get_content_cache()
    result = run_configured_cms_refresh(cache, settings)
    status = cache.get_status()
    summary["refresh"] = {
        "success": result.success,
        "cache_ready": result.cache_ready,
        "snapshot_replaced": result.snapshot_replaced,
        "pipeline_ok": result.pipeline_ok,
        "pipeline_issue_count": result.pipeline_issue_count,
        "error": result.error,
    }
    summary["cache"] = {
        "ready": cache.is_ready(),
        "last_success_at": (
            status.last_refresh_success_at.isoformat()
            if status.last_refresh_success_at
            else None
        ),
        "last_attempt_at": (
            status.last_refresh_attempt_at.isoformat()
            if status.last_refresh_attempt_at
            else None
        ),
        "last_error": status.last_error,
    }
    if cache.is_ready() and cache.get_snapshot() is not None:
        snap = cache.get_snapshot()
        summary["snapshot_hints"] = {
            "brand_name": snap.navigation.brand_name if snap else None,
            "hero_name": snap.hero.name if snap and snap.hero else None,
            "project_count": len(snap.projects) if snap else 0,
        }

    print(json.dumps(summary, indent=2))
    return 0 if result.success and cache.is_ready() else 1


if __name__ == "__main__":
    raise SystemExit(main())