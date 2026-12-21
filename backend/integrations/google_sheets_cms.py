"""Read-only Google Sheets access for the HRS_Portfolio_CMS workbook (32 CMS tabs).

Requires optional dependencies: google-auth, google-api-python-client.
Install with: pip install hrs-portfolio-backend[google]

Contact Messages and the Contact Writer workbook are out of scope for this module.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any


# Authoritative CMS read inventory (docs/GOOGLE_SHEETS_SCHEMA.md tabs 1–32).
CMS_WORKSHEET_NAMES: tuple[str, ...] = (
    "sections",
    "site_routes",
    "site_config",
    "hero_content",
    "profile_fields",
    "profile_activity",
    "profile_media",
    "profile_components",
    "social_links",
    "personal_resources",
    "work_intro",
    "achievements",
    "positions_of_responsibility",
    "certifications",
    "projects",
    "project_objectives",
    "project_key_features",
    "project_outcomes",
    "project_links",
    "journey_section_intros",
    "experience",
    "experience_project_contributions",
    "experience_achievements",
    "education",
    "skills",
    "beyond_section_config",
    "beyond_philosophy",
    "beyond_interests",
    "beyond_inspiration",
    "beyond_terminal",
    "contact_copy",
    "contact_methods",
)

CMS_READ_SCOPES: tuple[str, ...] = (
    "https://www.googleapis.com/auth/spreadsheets.readonly",
)

_WORKSHEET_RANGE_SUFFIX = "!A:ZZ"
CONTACT_MESSAGES_TAB = "Contact Messages"


class CmsConfigurationError(ValueError):
    """CMS spreadsheet id or credentials path is missing or invalid."""


@dataclass(frozen=True)
class CmsWorksheetData:
    """Raw worksheet values: row 1 headers, following rows are data (strings only)."""

    headers: list[str]
    rows: list[list[str]]


def resolve_credentials_path(credentials_path: str) -> Path:
    expanded = Path(credentials_path).expanduser()
    if not str(credentials_path).strip():
        raise CmsConfigurationError("CMS credentials path must be non-empty")
    return expanded


def validate_cms_configuration(
    *,
    spreadsheet_id: str | None,
    credentials_path: str | None,
) -> tuple[str, Path]:
    if not spreadsheet_id or not str(spreadsheet_id).strip():
        raise CmsConfigurationError("CMS google_spreadsheet_id is required")
    if not credentials_path or not str(credentials_path).strip():
        raise CmsConfigurationError(
            "CMS google_service_account_credentials_path is required"
        )
    resolved = resolve_credentials_path(credentials_path)
    if not resolved.is_file():
        raise CmsConfigurationError(
            f"CMS credentials file not found: {resolved}"
        )
    return str(spreadsheet_id).strip(), resolved


def _cell_to_str(value: Any) -> str:
    if value is None:
        return ""
    return str(value)


def _is_empty_row(row: list[Any]) -> bool:
    return not row or all(_cell_to_str(cell).strip() == "" for cell in row)


def parse_worksheet_values(raw: list[list[Any]] | None) -> CmsWorksheetData:
    if not raw:
        return CmsWorksheetData(headers=[], rows=[])
    if _is_empty_row(raw[0]):
        return CmsWorksheetData(headers=[], rows=[])

    headers = [_cell_to_str(cell) for cell in raw[0]]
    rows: list[list[str]] = []
    for raw_row in raw[1:]:
        if _is_empty_row(raw_row):
            continue
        row = [_cell_to_str(raw_row[i]) if i < len(raw_row) else "" for i in range(len(headers))]
        if len(raw_row) > len(headers):
            row.extend(_cell_to_str(cell) for cell in raw_row[len(headers) :])
        rows.append(row)
    return CmsWorksheetData(headers=headers, rows=rows)


def _worksheet_name_from_range(range_a1: str) -> str:
    quote = range_a1.startswith("'")
    if quote:
        end = range_a1.index("'", 1)
        return range_a1[1:end]
    before_bang = range_a1.split("!", 1)[0]
    return before_bang


def _batch_ranges_for_worksheets(worksheet_names: tuple[str, ...]) -> list[str]:
    return [f"{name}{_WORKSHEET_RANGE_SUFFIX}" for name in worksheet_names]


def _import_google_clients() -> tuple[Any, Any]:
    try:
        from google.oauth2 import service_account
        from googleapiclient.discovery import build
    except ImportError as exc:
        raise RuntimeError(
            "Google Sheets support requires optional deps: pip install -e '.[google]'"
        ) from exc
    return service_account, build


def build_cms_sheets_service(*, credentials_path: str | Path) -> Any:
    """Build an authenticated Sheets API v4 service (read-only CMS scope)."""
    path = credentials_path
    if isinstance(path, str):
        path = resolve_credentials_path(path)
    service_account, build = _import_google_clients()
    credentials = service_account.Credentials.from_service_account_file(
        str(path),
        scopes=list(CMS_READ_SCOPES),
    )
    return build("sheets", "v4", credentials=credentials, cache_discovery=False)


class GoogleSheetsCmsClient:
    """Read-only batch client for all CMS worksheets in one workbook."""

    def __init__(
        self,
        *,
        spreadsheet_id: str,
        credentials_path: str,
        service: Any | None = None,
    ) -> None:
        spreadsheet_id, resolved_path = validate_cms_configuration(
            spreadsheet_id=spreadsheet_id,
            credentials_path=credentials_path,
        )
        self._spreadsheet_id = spreadsheet_id
        self._credentials_path = resolved_path
        self._service = service

    @property
    def spreadsheet_id(self) -> str:
        return self._spreadsheet_id

    @property
    def credentials_path(self) -> Path:
        return self._credentials_path

    def _get_service(self) -> Any:
        if self._service is None:
            self._service = build_cms_sheets_service(
                credentials_path=self._credentials_path,
            )
        return self._service

    def fetch_all_worksheets(self) -> dict[str, CmsWorksheetData]:
        """Batch-read all 32 CMS tabs; keys are exact worksheet names."""
        service = self._get_service()
        ranges = _batch_ranges_for_worksheets(CMS_WORKSHEET_NAMES)
        response = (
            service.spreadsheets()
            .values()
            .batchGet(spreadsheetId=self._spreadsheet_id, ranges=ranges)
            .execute()
        )
        return _parse_batch_get_response(response)


def fetch_all_cms_worksheets(
    *,
    spreadsheet_id: str,
    credentials_path: str,
) -> dict[str, CmsWorksheetData]:
    """Convenience wrapper using ``GoogleSheetsCmsClient``."""
    return GoogleSheetsCmsClient(
        spreadsheet_id=spreadsheet_id,
        credentials_path=credentials_path,
    ).fetch_all_worksheets()


def _parse_batch_get_response(response: dict[str, Any]) -> dict[str, CmsWorksheetData]:
    value_ranges = response.get("valueRanges") or []
    by_name: dict[str, CmsWorksheetData] = {
        name: CmsWorksheetData(headers=[], rows=[]) for name in CMS_WORKSHEET_NAMES
    }

    for entry in value_ranges:
        range_a1 = entry.get("range", "")
        if not range_a1:
            continue
        sheet_name = _worksheet_name_from_range(range_a1)
        if sheet_name not in by_name:
            continue
        by_name[sheet_name] = parse_worksheet_values(entry.get("values"))

    return by_name