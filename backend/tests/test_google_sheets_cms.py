"""CMS Reader → Google Sheets batch read (mocked, Phase 8.3.3)."""

from __future__ import annotations

import sys
from pathlib import Path
from types import ModuleType
from unittest.mock import MagicMock, patch

import pytest

from integrations import google_sheets_cms as cms


def _cms_ranges() -> list[str]:
    return [f"{name}!A:ZZ" for name in cms.CMS_WORKSHEET_NAMES]


def _install_fake_google_batch_client(
    *,
    execute_return: dict | None = None,
    execute_side_effect: BaseException | None = None,
    from_file_side_effect: BaseException | None = None,
) -> tuple[MagicMock, MagicMock, MagicMock, dict[str, ModuleType]]:
    mock_from_file = MagicMock(name="from_service_account_file")
    if from_file_side_effect is not None:
        mock_from_file.side_effect = from_file_side_effect
    else:
        mock_from_file.return_value = MagicMock(name="credentials")

    mock_batch_get = MagicMock(name="batchGet")
    if execute_side_effect is not None:
        mock_batch_get.return_value.execute.side_effect = execute_side_effect
    else:
        mock_batch_get.return_value.execute.return_value = execute_return or {
            "valueRanges": [],
        }

    mock_service = MagicMock(name="sheets_service")
    mock_service.spreadsheets.return_value.values.return_value.batchGet = mock_batch_get
    mock_build = MagicMock(name="build", return_value=mock_service)

    service_account_mod = ModuleType("google.oauth2.service_account")
    service_account_mod.Credentials = MagicMock()
    service_account_mod.Credentials.from_service_account_file = mock_from_file

    oauth2_mod = ModuleType("google.oauth2")
    oauth2_mod.service_account = service_account_mod

    discovery_mod = ModuleType("googleapiclient.discovery")
    discovery_mod.build = mock_build

    google_mod = ModuleType("google")
    google_mod.oauth2 = oauth2_mod

    api_client_mod = ModuleType("googleapiclient")

    fake_modules = {
        "google": google_mod,
        "google.oauth2": oauth2_mod,
        "google.oauth2.service_account": service_account_mod,
        "googleapiclient": api_client_mod,
        "googleapiclient.discovery": discovery_mod,
    }
    return mock_build, mock_from_file, mock_batch_get, fake_modules


@pytest.fixture
def cms_creds_file(tmp_path: Path) -> Path:
    creds = tmp_path / "hrs-cms-reader.json"
    creds.write_text('{"type": "service_account"}', encoding="utf-8")
    return creds


def test_cms_worksheet_inventory_matches_schema() -> None:
    assert len(cms.CMS_WORKSHEET_NAMES) == 32
    assert cms.CONTACT_MESSAGES_TAB not in cms.CMS_WORKSHEET_NAMES
    assert cms.CMS_WORKSHEET_NAMES[0] == "sections"
    assert cms.CMS_WORKSHEET_NAMES[-1] == "contact_methods"


def test_missing_spreadsheet_id_raises() -> None:
    with pytest.raises(cms.CmsConfigurationError, match="google_spreadsheet_id"):
        cms.validate_cms_configuration(
            spreadsheet_id=None,
            credentials_path="/path/creds.json",
        )


def test_missing_credentials_path_raises() -> None:
    with pytest.raises(cms.CmsConfigurationError, match="credentials_path"):
        cms.validate_cms_configuration(
            spreadsheet_id="cms-id",
            credentials_path=None,
        )


def test_missing_credentials_file_raises(tmp_path: Path) -> None:
    missing = tmp_path / "missing.json"
    with pytest.raises(cms.CmsConfigurationError, match="not found"):
        cms.validate_cms_configuration(
            spreadsheet_id="cms-id",
            credentials_path=str(missing),
        )


def test_resolve_credentials_path_expands_tilde(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    home = tmp_path / "home"
    cfg = home / ".config" / "hrs-portfolio"
    cfg.mkdir(parents=True)
    creds = cfg / "hrs-cms-reader.json"
    creds.write_text("{}", encoding="utf-8")
    monkeypatch.setenv("HOME", str(home))
    resolved = cms.resolve_credentials_path("~/.config/hrs-portfolio/hrs-cms-reader.json")
    assert resolved == creds


def test_build_cms_sheets_service_readonly_scope_and_path(cms_creds_file: Path) -> None:
    _mock_build, mock_from_file, _batch, fake_modules = _install_fake_google_batch_client()

    with patch.dict(sys.modules, fake_modules):
        cms.build_cms_sheets_service(credentials_path=cms_creds_file)

    mock_from_file.assert_called_once_with(
        str(cms_creds_file),
        scopes=["https://www.googleapis.com/auth/spreadsheets.readonly"],
    )


def test_client_construction_with_injected_service(cms_creds_file: Path) -> None:
    service = MagicMock()
    client = cms.GoogleSheetsCmsClient(
        spreadsheet_id="cms-workbook-id",
        credentials_path=str(cms_creds_file),
        service=service,
    )
    assert client.spreadsheet_id == "cms-workbook-id"
    assert client.credentials_path == cms_creds_file


def test_fetch_all_worksheets_batch_get_success(cms_creds_file: Path) -> None:
    value_ranges = [
        {
            "range": "sections!A1:C2",
            "values": [
                ["section_id", "visibility_status", "display_order"],
                ["hero", "SHOW", "1"],
            ],
        },
        {
            "range": "site_routes!A1:A1",
            "values": [["route_id"]],
        },
    ]
    for name in cms.CMS_WORKSHEET_NAMES:
        if name in ("sections", "site_routes"):
            continue
        value_ranges.append({"range": f"{name}!A1:A0"})

    _mock_build, _from_file, mock_batch_get, _fake_modules = _install_fake_google_batch_client(
        execute_return={"valueRanges": value_ranges},
    )

    mock_service = MagicMock()
    mock_service.spreadsheets.return_value.values.return_value.batchGet = mock_batch_get
    client = cms.GoogleSheetsCmsClient(
        spreadsheet_id="cms-workbook-id",
        credentials_path=str(cms_creds_file),
        service=mock_service,
    )

    data = client.fetch_all_worksheets()

    mock_batch_get.assert_called_once_with(
        spreadsheetId="cms-workbook-id",
        ranges=_cms_ranges(),
    )
    assert set(data.keys()) == set(cms.CMS_WORKSHEET_NAMES)
    assert data["sections"].headers == ["section_id", "visibility_status", "display_order"]
    assert data["sections"].rows == [["hero", "SHOW", "1"]]
    assert data["site_routes"].headers == ["route_id"]
    assert data["site_routes"].rows == []
    assert data["skills"].headers == []
    assert data["skills"].rows == []


def test_fetch_all_worksheets_uses_expanded_credential_path(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    home = tmp_path / "home"
    cfg = home / ".config" / "hrs-portfolio"
    cfg.mkdir(parents=True)
    creds = cfg / "hrs-cms-reader.json"
    creds.write_text("{}", encoding="utf-8")
    monkeypatch.setenv("HOME", str(home))

    _mock_build, mock_from_file, mock_batch_get, fake_modules = _install_fake_google_batch_client()

    with patch.dict(sys.modules, fake_modules):
        cms.fetch_all_cms_worksheets(
            spreadsheet_id="cms-workbook-id",
            credentials_path="~/.config/hrs-portfolio/hrs-cms-reader.json",
        )

    mock_from_file.assert_called_once()
    call_path = mock_from_file.call_args[0][0]
    assert call_path == str(creds)
    mock_batch_get.assert_called_once()


def test_parse_worksheet_values_skips_empty_rows() -> None:
    parsed = cms.parse_worksheet_values(
        [
            ["id", "name"],
            ["1", "Alpha"],
            ["", ""],
            ["2", "Beta"],
        ]
    )
    assert parsed.headers == ["id", "name"]
    assert parsed.rows == [["1", "Alpha"], ["2", "Beta"]]


def test_parse_worksheet_values_empty_sheet() -> None:
    assert cms.parse_worksheet_values(None) == cms.CmsWorksheetData(headers=[], rows=[])
    assert cms.parse_worksheet_values([]) == cms.CmsWorksheetData(headers=[], rows=[])


def test_google_api_error_propagates(cms_creds_file: Path) -> None:
    _mock_build, _from_file, mock_batch_get, fake_modules = _install_fake_google_batch_client(
        execute_side_effect=RuntimeError("Google API simulated failure"),
    )
    mock_service = MagicMock()
    mock_service.spreadsheets.return_value.values.return_value.batchGet = mock_batch_get
    client = cms.GoogleSheetsCmsClient(
        spreadsheet_id="cms-id",
        credentials_path=str(cms_creds_file),
        service=mock_service,
    )

    with pytest.raises(RuntimeError, match="Google API simulated failure"):
        client.fetch_all_worksheets()


def test_authentication_error_propagates(cms_creds_file: Path) -> None:
    _mock_build, _from_file, _batch, fake_modules = _install_fake_google_batch_client(
        from_file_side_effect=OSError("Invalid service account"),
    )

    with patch.dict(sys.modules, fake_modules):
        with pytest.raises(OSError, match="Invalid service account"):
            cms.GoogleSheetsCmsClient(
                spreadsheet_id="cms-id",
                credentials_path=str(cms_creds_file),
            ).fetch_all_worksheets()


import importlib.util


@pytest.mark.skipif(
    importlib.util.find_spec("google") is not None,
    reason="Optional google deps are installed (live CMS environment)",
)
def test_missing_google_dependencies() -> None:
    saved = {
        k: sys.modules[k]
        for k in list(sys.modules)
        if k == "google" or k.startswith("google.") or k.startswith("googleapiclient")
    }
    for key in list(saved):
        sys.modules.pop(key, None)

    try:
        with pytest.raises(RuntimeError, match="optional deps"):
            cms.build_cms_sheets_service(credentials_path="/any/creds.json")
    finally:
        sys.modules.update(saved)


def test_batch_ranges_exclude_contact_messages() -> None:
    ranges = cms._batch_ranges_for_worksheets(cms.CMS_WORKSHEET_NAMES)
    assert len(ranges) == 32
    assert all(cms.CONTACT_MESSAGES_TAB not in r for r in ranges)


def test_module_does_not_reference_contact_settings() -> None:
    source = Path(cms.__file__).read_text(encoding="utf-8")
    assert "contact_spreadsheet_id" not in source
    assert "contact_service_account" not in source
    assert "google_sheets_contact" not in source


def test_worksheet_name_from_quoted_range() -> None:
    assert cms._worksheet_name_from_range("'site_routes'!A1:B2") == "site_routes"


def test_missing_worksheet_in_batch_response_returns_empty_rows(cms_creds_file: Path) -> None:
    """When API omits a tab from valueRanges, client still returns an empty worksheet entry."""
    mock_batch_get = MagicMock()
    mock_batch_get.return_value.execute.return_value = {
        "valueRanges": [
            {
                "range": "sections!A1:A1",
                "values": [["section_id"]],
            },
        ],
    }
    mock_service = MagicMock()
    mock_service.spreadsheets.return_value.values.return_value.batchGet = mock_batch_get
    client = cms.GoogleSheetsCmsClient(
        spreadsheet_id="cms-id",
        credentials_path=str(cms_creds_file),
        service=mock_service,
    )
    data = client.fetch_all_worksheets()
    assert data["projects"] == cms.CmsWorksheetData(headers=[], rows=[])