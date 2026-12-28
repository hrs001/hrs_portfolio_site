"""Parse CMS worksheet rows without domain mapping."""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date
from enum import Enum
from typing import Any

_ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

from integrations.google_sheets_cms import CmsWorksheetData
from services.cms_workbook_spec import CMS_REQUIRED_HEADERS, VISIBILITY_VALUES


class IssueSeverity(str, Enum):
    ROW_SKIP = "row_skip"
    WARNING = "warning"
    FATAL = "fatal"


@dataclass(frozen=True)
class ContentPipelineIssue:
    severity: IssueSeverity
    worksheet: str
    row_number: int | None  # 1-based sheet row; row 1 = headers
    field: str | None
    code: str
    message: str


def rows_as_dicts(worksheet: CmsWorksheetData) -> list[dict[str, str]]:
    """Map data rows to header-keyed dicts (strings)."""
    if not worksheet.headers:
        return []
    header_count = len(worksheet.headers)
    mapped: list[dict[str, str]] = []
    for row in worksheet.rows:
        cells = {worksheet.headers[i]: row[i] if i < len(row) else "" for i in range(header_count)}
        if len(row) > header_count:
            for i in range(header_count, len(row)):
                cells[f"__col_{i}"] = row[i]
        mapped.append(cells)
    return mapped


def validate_worksheet_headers(
    worksheet_name: str,
    worksheet: CmsWorksheetData,
) -> list[ContentPipelineIssue]:
    required = CMS_REQUIRED_HEADERS.get(worksheet_name)
    if required is None:
        return [
            ContentPipelineIssue(
                severity=IssueSeverity.FATAL,
                worksheet=worksheet_name,
                row_number=1,
                field=None,
                code="unknown_worksheet",
                message=f"Worksheet {worksheet_name!r} is not part of the CMS inventory",
            )
        ]
    if not worksheet.headers:
        return [
            ContentPipelineIssue(
                severity=IssueSeverity.FATAL,
                worksheet=worksheet_name,
                row_number=1,
                field=None,
                code="missing_headers",
                message="Worksheet has no header row",
            )
        ]
    missing = [col for col in required if col not in worksheet.headers]
    if missing:
        return [
            ContentPipelineIssue(
                severity=IssueSeverity.FATAL,
                worksheet=worksheet_name,
                row_number=1,
                field=col,
                code="missing_required_header",
                message=f"Required column header {col!r} is missing",
            )
            for col in missing
        ]
    return []


def parse_visibility(
    value: str,
    *,
    worksheet: str,
    row_number: int,
    field: str = "visibility_status",
) -> tuple[str | None, ContentPipelineIssue | None]:
    normalized = value.strip()
    if not normalized:
        return None, ContentPipelineIssue(
            severity=IssueSeverity.ROW_SKIP,
            worksheet=worksheet,
            row_number=row_number,
            field=field,
            code="missing_visibility_status",
            message="visibility_status is required",
        )
    if normalized not in VISIBILITY_VALUES:
        return None, ContentPipelineIssue(
            severity=IssueSeverity.ROW_SKIP,
            worksheet=worksheet,
            row_number=row_number,
            field=field,
            code="invalid_visibility_status",
            message=f"visibility_status must be one of {sorted(VISIBILITY_VALUES)}",
        )
    return normalized, None


def is_show(visibility: str | None) -> bool:
    return visibility == "SHOW"


def parse_int(
    value: str,
    *,
    worksheet: str,
    row_number: int,
    field: str,
    required: bool = True,
) -> tuple[int | None, ContentPipelineIssue | None]:
    trimmed = value.strip()
    if not trimmed:
        if required:
            return None, ContentPipelineIssue(
                severity=IssueSeverity.ROW_SKIP,
                worksheet=worksheet,
                row_number=row_number,
                field=field,
                code="missing_integer",
                message=f"{field} is required",
            )
        return None, None
    try:
        return int(trimmed), None
    except ValueError:
        return None, ContentPipelineIssue(
            severity=IssueSeverity.ROW_SKIP,
            worksheet=worksheet,
            row_number=row_number,
            field=field,
            code="invalid_integer",
            message=f"{field} must be an integer",
        )


def parse_bool(
    value: str,
    *,
    worksheet: str,
    row_number: int,
    field: str,
    required: bool = True,
) -> tuple[bool | None, ContentPipelineIssue | None]:
    trimmed = value.strip().upper()
    if not trimmed:
        if required:
            return None, ContentPipelineIssue(
                severity=IssueSeverity.ROW_SKIP,
                worksheet=worksheet,
                row_number=row_number,
                field=field,
                code="missing_boolean",
                message=f"{field} is required",
            )
        return None, None
    if trimmed == "TRUE":
        return True, None
    if trimmed == "FALSE":
        return False, None
    return None, ContentPipelineIssue(
        severity=IssueSeverity.ROW_SKIP,
        worksheet=worksheet,
        row_number=row_number,
        field=field,
        code="invalid_boolean",
        message=f"{field} must be TRUE or FALSE",
    )


def split_csv(value: str) -> list[str]:
    if not value or not value.strip():
        return []
    return [part.strip() for part in value.split(",") if part.strip()]


def split_bullets(value: str) -> list[str]:
    """Split prose bullet cells intelligently without breaking sentences at inline commas:
    - If semicolons or newlines are present, split on `;` or `\n`.
    - Otherwise split on `,` only when it is NOT inside prose (i.e. keep full sentences ending in `.` together unless separated by `;` or `\n`, or split comma-separated bullet lists).
    """
    if not value or not value.strip():
        return []
    trimmed = value.strip()
    if ";" in trimmed or "\n" in trimmed:
        raw_parts = [p.strip() for p in re.split(r"[;\n]+", trimmed) if p.strip()]
    elif ". " in trimmed or trimmed.endswith("."):
        # Multi-sentence prose without semicolons (e.g. epc-01..03): split into complete sentences
        # instead of slicing mid-sentence at ", 1M users" or ", combining discount optimization"!
        raw_parts = [p.strip() for p in re.split(r"(?<=\.)\s+", trimmed) if p.strip()]
    else:
        raw_parts = [p.strip() for p in re.split(r",(?!\d)", trimmed) if p.strip()]

    normalized: list[str] = []
    for p in raw_parts:
        normalized.append(p[0].upper() + p[1:] if p else p)
    return normalized


def optional_str(value: str) -> str | None:
    trimmed = value.strip()
    return trimmed if trimmed else None


def merge_child_values(inline: str, children: list[str]) -> list[str]:
    merged = split_csv(inline)
    merged.extend(children)
    return merged


def parse_iso_date(
    value: str,
    *,
    worksheet: str,
    row_number: int,
    field: str,
    required: bool = True,
) -> tuple[str | None, ContentPipelineIssue | None]:
    """Validate Sheets date cells documented as YYYY-MM-DD (schema rule 4)."""
    trimmed = value.strip()
    if not trimmed:
        if required:
            return None, ContentPipelineIssue(
                severity=IssueSeverity.ROW_SKIP,
                worksheet=worksheet,
                row_number=row_number,
                field=field,
                code="missing_date",
                message=f"{field} is required (YYYY-MM-DD)",
            )
        return None, None
    if not _ISO_DATE_RE.match(trimmed):
        return None, ContentPipelineIssue(
            severity=IssueSeverity.ROW_SKIP,
            worksheet=worksheet,
            row_number=row_number,
            field=field,
            code="invalid_date_format",
            message=f"{field} must use YYYY-MM-DD format",
        )
    try:
        date.fromisoformat(trimmed)
    except ValueError:
        return None, ContentPipelineIssue(
            severity=IssueSeverity.ROW_SKIP,
            worksheet=worksheet,
            row_number=row_number,
            field=field,
            code="invalid_calendar_date",
            message=f"{field} is not a valid calendar date",
        )
    return trimmed, None