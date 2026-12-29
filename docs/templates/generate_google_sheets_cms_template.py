#!/usr/bin/env python3
"""Generate Google_Sheets_CMS_Template.xlsx from docs/GOOGLE_SHEETS_SCHEMA.md (Phase 8.1)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

OUT_DIR = Path(__file__).resolve().parent
OUT_FILE = OUT_DIR / "Google_Sheets_CMS_Template.xlsx"

VISIBILITY = ["SHOW", "HIDE", "DRAFT"]
BOOL_TF = ["TRUE", "FALSE"]

SHEETS: dict[str, list[str]] = {
    "sections": [
        "section_id",
        "visibility_status",
        "display_order",
        "nav_label",
        "anchor_id",
    ],
    "site_routes": [
        "route_id",
        "visibility_status",
        "sort_order",
        "label",
        "path",
    ],
    "site_config": ["config_key", "value", "visibility_status"],
    "hero_content": [
        "entry_id",
        "visibility_status",
        "introduction",
        "hero_tagline_override",
        "explore_cta_label",
        "contact_cta_label",
        "background_image_url",
        "background_image_alt",
        "background_object_position",
        "sort_order",
    ],
    "profile_fields": ["field_key", "value", "visibility_status", "sort_order"],
    "profile_activity": [
        "entry_id",
        "list_key",
        "title",
        "detail",
        "visibility_status",
        "sort_order",
    ],
    "profile_media": [
        "media_id",
        "visibility_status",
        "image_url",
        "image_alt",
        "object_position",
        "sort_order",
    ],
    "profile_components": [
        "component_id",
        "section_id",
        "component_type",
        "visibility_status",
        "display_order",
        "config_json",
    ],
    "social_links": [
        "id",
        "platform",
        "label",
        "url",
        "icon",
        "display_surfaces",
        "visibility_status",
        "sort_order",
    ],
    "personal_resources": [
        "id",
        "title",
        "description",
        "url",
        "category",
        "document_type",
        "is_primary_resume",
        "visibility_status",
        "sort_order",
    ],
    "work_intro": [
        "entry_id",
        "visibility_status",
        "title",
        "introduction",
        "sort_order",
    ],
    "achievements": [
        "id",
        "visibility_status",
        "competition_name",
        "rank",
        "description",
        "sort_order",
    ],
    "positions_of_responsibility": [
        "id",
        "visibility_status",
        "role_title",
        "organization",
        "start_date",
        "end_date",
        "is_present",
        "responsibilities",
        "outcomes",
        "sort_order",
    ],
    "certifications": [
        "id",
        "visibility_status",
        "name",
        "issuer",
        "issue_date",
        "expiry_date",
        "verification_url",
        "sort_order",
    ],
    "projects": [
        "project_id",
        "visibility_status",
        "title",
        "short_description",
        "categories",
        "technologies",
        "archive_sort_order",
        "featured",
        "featured_sort_order",
        "summary",
        "year",
        "thumbnail_url",
        "github_url",
        "demo_url",
        "objectives",
        "key_features",
        "outcomes",
        "problem_statement",
    ],
    "project_objectives": [
        "id",
        "project_id",
        "value",
        "visibility_status",
        "sort_order",
    ],
    "project_key_features": [
        "id",
        "project_id",
        "value",
        "visibility_status",
        "sort_order",
    ],
    "project_outcomes": [
        "id",
        "project_id",
        "value",
        "visibility_status",
        "sort_order",
    ],
    "project_links": [
        "id",
        "project_id",
        "link_kind",
        "url",
        "visibility_status",
        "sort_order",
    ],
    "journey_section_intros": [
        "intro_key",
        "visibility_status",
        "title",
        "introduction",
        "sort_order",
    ],
    "experience": [
        "id",
        "visibility_status",
        "organization",
        "role",
        "start_date",
        "end_date",
        "is_present",
        "company_introduction",
        "responsibilities",
        "sort_order",
    ],
    "experience_project_contributions": [
        "id",
        "experience_id",
        "project_id",
        "responsibilities",
        "visibility_status",
        "sort_order",
    ],
    "experience_achievements": [
        "id",
        "parent_type",
        "parent_id",
        "text",
        "highlight",
        "visibility_status",
        "sort_order",
    ],
    "education": [
        "id",
        "visibility_status",
        "institution",
        "degree",
        "start_date",
        "end_date",
        "is_present",
        "cgpa",
        "coursework",
        "additional_details",
        "sort_order",
    ],
    "skill_categories": ["id", "visibility_status", "title", "sort_order"],
    "skills": ["id", "visibility_status", "category_id", "name", "sort_order"],
    "beyond_section_config": [
        "config_key",
        "visibility_status",
        "image_url",
        "image_alt",
        "sort_order",
    ],
    "beyond_philosophy": [
        "id",
        "visibility_status",
        "variant",
        "title",
        "body",
        "emphasis",
        "image_url",
        "image_alt",
        "icon",
        "sort_order",
    ],
    "beyond_interests": [
        "interest_id",
        "visibility_status",
        "title",
        "description",
        "image_url",
        "image_alt",
        "icon",
        "layout_variant",
        "sort_order",
    ],
    "beyond_inspiration": [
        "id",
        "visibility_status",
        "title",
        "category",
        "attribution",
        "cover_image_url",
        "cover_image_alt",
        "display_cover_url",
        "description",
        "reflection",
        "url",
        "sort_order",
    ],
    "beyond_terminal": [
        "entry_id",
        "visibility_status",
        "sign_off",
        "command_line",
        "sort_order",
    ],
    "contact_copy": ["copy_key", "visibility_status", "body", "sort_order"],
    "contact_methods": [
        "id",
        "visibility_status",
        "kind",
        "label",
        "value",
        "sort_order",
    ],
    "Contact Messages": ["Name", "Email", "Message", "Submitted At"],
}

EXPECTED_SHEET_ORDER = list(SHEETS.keys())

COLUMN_LISTS: dict[str, list[str]] = {
    "visibility_status": VISIBILITY,
    "section_id": ["hero", "profile", "journey", "work", "beyond", "contact"],
    "list_key": ["currently_working_on", "upcoming_projects"],
    "media_id": ["portrait", "logo"],
    "component_id": ["resume", "social_links", "availability", "contact_cta"],
    "component_type": [
        "ResumeButton",
        "SocialLinks",
        "AvailabilityIndicator",
        "ContactCta",
    ],
    "platform": ["linkedin", "github", "kaggle", "huggingface"],
    "display_surfaces": ["profile", "contact", "profile,contact"],
    "document_type": ["resume", "cover_letter", "other"],
    "is_primary_resume": BOOL_TF,
    "featured": BOOL_TF,
    "is_present": BOOL_TF,
    "intro_key": ["professional", "academic", "technical"],
    "parent_type": ["experience", "experience_project"],
    "variant": ["quote", "principle"],
    "layout_variant": ["default", "wide", "tall", "feature"],
    "kind": ["email", "phone", "whatsapp", "url", "link"],
    "link_kind": ["github", "demo"],
    "copy_key": ["section_intro"],
}

SHEET_COLUMN_LISTS: dict[tuple[str, str], list[str]] = {
    ("site_config", "config_key"): ["header_brand_name"],
    ("beyond_section_config", "config_key"): ["experience_background_image"],
    ("profile_components", "section_id"): ["profile"],
}


def list_formula(values: list[str]) -> str:
    return '"' + ",".join(values) + '"'


def col_letter_for(headers: list[str], name: str) -> str:
    return get_column_letter(headers.index(name) + 1)


def add_list_validation(ws, col: str, values: list[str], max_row: int = 5000) -> None:
    dv = DataValidation(
        type="list",
        formula1=list_formula(values),
        allow_blank=True,
        showErrorMessage=True,
    )
    dv.error = "Value must be from the allowed list."
    dv.errorTitle = "Invalid value"
    dv.add(f"{col}2:{col}{max_row}")
    ws.add_data_validation(dv)


def build() -> None:
    wb = Workbook()
    wb.remove(wb.active)

    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill("solid", fgColor="2F5496")
    header_align = Alignment(horizontal="center", vertical="center", wrap_text=True)

    for sheet_name in EXPECTED_SHEET_ORDER:
        headers = SHEETS[sheet_name]
        ws = wb.create_sheet(title=sheet_name)
        for col_idx, header in enumerate(headers, start=1):
            cell = ws.cell(row=1, column=col_idx, value=header)
            cell.font = header_font
            cell.fill = header_fill
            cell.alignment = header_align
            ws.column_dimensions[get_column_letter(col_idx)].width = min(
                max(len(header) + 2, 12), 40
            )

        last_col = get_column_letter(len(headers))
        ws.freeze_panes = "A2"
        ws.auto_filter.ref = f"A1:{last_col}1"

        if sheet_name == "Contact Messages":
            continue

        if "visibility_status" in headers:
            add_list_validation(
                ws, col_letter_for(headers, "visibility_status"), VISIBILITY
            )

        for header in headers:
            key = (sheet_name, header)
            if key in SHEET_COLUMN_LISTS:
                add_list_validation(
                    ws, col_letter_for(headers, header), SHEET_COLUMN_LISTS[key]
                )
            elif header in COLUMN_LISTS and header != "visibility_status":
                add_list_validation(
                    ws, col_letter_for(headers, header), COLUMN_LISTS[header]
                )

    wb.save(OUT_FILE)


def verify() -> dict:
    report: dict = {"ok": True, "errors": [], "sheets": []}
    wb = load_workbook(OUT_FILE, read_only=False, data_only=True)

    if len(wb.sheetnames) != 33:
        report["ok"] = False
        report["errors"].append(f"Sheet count {len(wb.sheetnames)} != 33")

    if wb.sheetnames != EXPECTED_SHEET_ORDER:
        report["ok"] = False
        report["errors"].append("Sheet order/names mismatch")

    cms_sheets = [n for n in EXPECTED_SHEET_ORDER if n != "Contact Messages"]
    for name in EXPECTED_SHEET_ORDER:
        ws = wb[name]
        expected_headers = SHEETS[name]
        actual_headers = [
            ws.cell(1, c).value for c in range(1, len(expected_headers) + 1)
        ]

        if ws.cell(1, len(expected_headers) + 1).value is not None:
            report["ok"] = False
            report["errors"].append(f"{name}: extra columns in row 1")

        if actual_headers != expected_headers:
            report["ok"] = False
            report["errors"].append(f"{name}: headers {actual_headers} != {expected_headers}")

        if len(actual_headers) != len(set(actual_headers)):
            report["ok"] = False
            report["errors"].append(f"{name}: duplicate headers")

        if ws.max_row > 1:
            for r in range(2, ws.max_row + 1):
                if any(
                    ws.cell(r, c).value is not None
                    for c in range(1, len(expected_headers) + 1)
                ):
                    report["ok"] = False
                    report["errors"].append(f"{name}: data in row {r}")
                    break

        dv_count = len(ws.data_validations.dataValidation) if ws.data_validations else 0
        needs_visibility = (
            name != "Contact Messages" and "visibility_status" in expected_headers
        )
        if needs_visibility and dv_count < 1:
            report["ok"] = False
            report["errors"].append(f"{name}: missing data validations")

        report["sheets"].append(
            {
                "name": name,
                "column_count": len(expected_headers),
                "data_validations": dv_count,
                "frozen_row1": ws.freeze_panes == "A2",
                "auto_filter": ws.auto_filter.ref is not None,
            }
        )

    wb.close()
    report["cms_tab_count"] = len(cms_sheets)
    report["total_tabs"] = len(EXPECTED_SHEET_ORDER)
    return report


def main() -> int:
    build()
    report = verify()
    print(json.dumps(report, indent=2))
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())