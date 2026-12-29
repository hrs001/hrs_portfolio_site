#!/usr/bin/env python3
"""Add skill_categories tab and category_id column on skills (one-time CMS migration)."""

from __future__ import annotations

import sys
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from core.settings import get_settings  # noqa: E402
from integrations.google_sheets_cms import (  # noqa: E402
    build_cms_sheets_service,
    fetch_all_cms_worksheets,
)
from services.skill_category_defaults import (  # noqa: E402
    DEFAULT_SKILL_CATEGORIES,
    LEGACY_SKILL_CATEGORY_BY_ID,
)

CATEGORIES: list[tuple[str, str, str, str]] = [
    (item.id, "SHOW", item.title, str(item.sort_order)) for item in DEFAULT_SKILL_CATEGORIES
]


def main() -> int:
    load_dotenv(ROOT / ".env")
    settings = get_settings()
    if not settings.google_spreadsheet_id or not settings.google_service_account_credentials_path:
        print("CMS spreadsheet credentials are not configured.", file=sys.stderr)
        return 1

    service = build_cms_sheets_service(
        credentials_path=settings.google_service_account_credentials_path,
    )
    spreadsheet_id = settings.google_spreadsheet_id

    meta = service.spreadsheets().get(spreadsheetId=spreadsheet_id).execute()
    sheet_titles = {sh["properties"]["title"] for sh in meta.get("sheets", [])}
    if "skill_categories" not in sheet_titles:
        service.spreadsheets().batchUpdate(
            spreadsheetId=spreadsheet_id,
            body={
                "requests": [
                    {
                        "addSheet": {
                            "properties": {
                                "title": "skill_categories",
                                "gridProperties": {"rowCount": 32, "columnCount": 8},
                            }
                        }
                    }
                ]
            },
        ).execute()

    category_values: list[list[str]] = [
        ["id", "visibility_status", "title", "sort_order"],
        *[list(row) for row in CATEGORIES],
    ]
    service.spreadsheets().values().update(
        spreadsheetId=spreadsheet_id,
        range="skill_categories!A1",
        valueInputOption="RAW",
        body={"values": category_values},
    ).execute()

    data = fetch_all_cms_worksheets(
        spreadsheet_id=spreadsheet_id,
        credentials_path=settings.google_service_account_credentials_path,
    )
    skills = data["skills"]
    headers = list(skills.headers)
    if "category_id" not in headers:
        insert_at = 2 if len(headers) >= 2 else len(headers)
        headers.insert(insert_at, "category_id")

    rows_out: list[list[str]] = [headers]
    for row in skills.rows:
        skill_id = row.get("id", "").strip()
        category_id = LEGACY_SKILL_CATEGORY_BY_ID.get(skill_id, row.get("category_id", "").strip())
        values = [row.get(header, "").strip() if header != "category_id" else category_id for header in headers]
        rows_out.append(values)

    service.spreadsheets().values().update(
        spreadsheetId=spreadsheet_id,
        range="skills!A1",
        valueInputOption="RAW",
        body={"values": rows_out},
    ).execute()

    print(f"Seeded {len(CATEGORIES)} skill categories and updated {len(rows_out) - 1} skill rows.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())