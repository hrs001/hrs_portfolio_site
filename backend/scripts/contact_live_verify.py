"""Phase 8.3.12 live Contact Writer checks (no credential contents in output)."""

from __future__ import annotations

import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

from core.settings import get_settings

CMS_READ_SCOPE = ("https://www.googleapis.com/auth/spreadsheets.readonly",)
CONTACT_WRITE_SCOPE = ("https://www.googleapis.com/auth/spreadsheets",)

TEST_NAME = "Portfolio CMS Integration Test"
TEST_EMAIL = "integration-test@example.com"
TEST_MESSAGE = (
    "Phase 8.3.12 — Google Sheets Contact Writer live integration verification."
)
CONTACT_RANGE = "Contact Messages!A:D"


def _service(credentials_path: str, scopes: tuple[str, ...]):
    creds = service_account.Credentials.from_service_account_file(
        str(Path(credentials_path).expanduser()),
        scopes=list(scopes),
    )
    return build("sheets", "v4", credentials=creds, cache_discovery=False)


def _client_email(credentials_path: str) -> str:
    import json as _json

    data = _json.loads(Path(credentials_path).expanduser().read_text(encoding="utf-8"))
    return str(data.get("client_email", ""))


def _try_op(label: str, fn) -> dict[str, object]:
    try:
        fn()
        return {"check": label, "result": "allowed"}
    except HttpError as exc:
        status = exc.resp.status if exc.resp else None
        return {"check": label, "result": "denied", "http_status": status}
    except Exception as exc:
        return {"check": label, "result": "error", "error": exc.__class__.__name__}


def _read_contact_rows(service, spreadsheet_id: str) -> list[list[str]]:
    result = (
        service.spreadsheets()
        .values()
        .get(spreadsheetId=spreadsheet_id, range=CONTACT_RANGE)
        .execute()
    )
    return result.get("values", [])


def main() -> int:
    settings = get_settings()
    cms_path = settings.google_service_account_credentials_path
    contact_path = settings.contact_service_account_credentials_path
    cms_id = settings.google_spreadsheet_id
    contact_id = settings.contact_spreadsheet_id

    report: dict[str, object] = {
        "contact_storage_mode": settings.contact_storage_mode,
        "contact_spreadsheet_id": contact_id,
        "cms_spreadsheet_id": cms_id,
        "contact_credentials_path": str(Path(contact_path or "").expanduser()) if contact_path else None,
        "cms_credentials_path": str(Path(cms_path or "").expanduser()) if cms_path else None,
        "contact_service_account": _client_email(contact_path) if contact_path else None,
        "cms_service_account": _client_email(cms_path) if cms_path else None,
        "contact_scope_configured": list(CONTACT_WRITE_SCOPE),
        "cms_scope_configured": list(CMS_READ_SCOPE),
    }

    if not all([cms_path, contact_path, cms_id, contact_id]):
        print(json.dumps({**report, "error": "missing configuration"}, indent=2))
        return 2

    cms_svc = _service(cms_path, CMS_READ_SCOPE)
    contact_svc = _service(contact_path, CONTACT_WRITE_SCOPE)

    isolation = [
        _try_op(
            "cms_reader_read_cms_workbook",
            lambda: cms_svc.spreadsheets().get(spreadsheetId=cms_id).execute(),
        ),
        _try_op(
            "cms_reader_read_contact_workbook",
            lambda: cms_svc.spreadsheets().get(spreadsheetId=contact_id).execute(),
        ),
        _try_op(
            "contact_writer_read_contact_workbook_metadata",
            lambda: contact_svc.spreadsheets().get(spreadsheetId=contact_id).execute(),
        ),
        _try_op(
            "contact_writer_read_cms_workbook",
            lambda: contact_svc.spreadsheets().get(spreadsheetId=cms_id).execute(),
        ),
    ]
    report["permission_isolation"] = isolation

    rows_before = _read_contact_rows(contact_svc, contact_id)
    matching_before = [
        row for row in rows_before if len(row) >= 3 and row[0] == TEST_NAME and row[2] == TEST_MESSAGE
    ]
    report["matching_test_rows_before"] = len(matching_before)

    import httpx

    api_base = "http://127.0.0.1:8000/api/v1"
    with httpx.Client(timeout=30) as client:
        honeypot = client.post(
            f"{api_base}/contact/messages",
            json={
                "name": "Bot",
                "email": "bot@example.com",
                "message": "Should not store",
                "website": "https://spam.example",
            },
        )
        report["honeypot_status"] = honeypot.status_code
        report["honeypot_body"] = honeypot.json() if honeypot.status_code == 200 else honeypot.text[:200]

        invalid = client.post(
            f"{api_base}/contact/messages",
            json={"name": "", "email": "not-an-email", "message": "x"},
        )
        report["invalid_input_status"] = invalid.status_code

        live = client.post(
            f"{api_base}/contact/messages",
            json={
                "name": TEST_NAME,
                "email": TEST_EMAIL,
                "message": TEST_MESSAGE,
            },
        )
        report["live_post_status"] = live.status_code
        report["live_post_body"] = live.json() if live.is_success else live.text[:300]

        health = client.get(f"{api_base}/health")
        report["cms_health_status"] = health.status_code
        if health.is_success:
            report["cms_cache_ready"] = health.json().get("content_cache", {}).get("ready")

    rows_after = _read_contact_rows(contact_svc, contact_id)
    matching_after = [
        row for row in rows_after if len(row) >= 3 and row[0] == TEST_NAME and row[2] == TEST_MESSAGE
    ]
    report["matching_test_rows_after"] = len(matching_after)
    report["new_matching_rows"] = len(matching_after) - len(matching_before)

    if matching_after:
        last = matching_after[-1]
        report["verified_row"] = {
            "name": last[0] if len(last) > 0 else None,
            "email": last[1] if len(last) > 1 else None,
            "message": last[2] if len(last) > 2 else None,
            "submitted_at": last[3] if len(last) > 3 else None,
        }
        ts = last[3] if len(last) > 3 else ""
        report["timestamp_format_ok"] = bool(
            re.match(r"^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC$", ts)
        )

    rows_after_honeypot = [
        row for row in rows_after if len(row) >= 2 and row[1] == "bot@example.com"
    ]
    report["honeypot_rows_in_sheet"] = len(rows_after_honeypot)

    ok = (
        report.get("live_post_status") == 200
        and report.get("new_matching_rows") == 1
        and report.get("honeypot_status") == 200
        and report.get("invalid_input_status") == 422
        and report.get("cms_health_status") == 200
        and report.get("cms_cache_ready") is True
    )
    report["overall_ok"] = ok
    print(json.dumps(report, indent=2, default=str))
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())