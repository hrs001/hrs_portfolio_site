"""Contact Writer → Google Sheets append (mocked, Phase 8.3.2)."""

import sys
from datetime import datetime, timezone
from types import ModuleType
from unittest.mock import MagicMock, patch

import pytest

from integrations import google_sheets_contact
from services.contact_storage import ContactRecord, GoogleSheetsContactStorage

EXPECTED_APPEND_RANGE = "Contact Messages!A:D"


def _install_fake_google_client(
    *,
    execute_side_effect: BaseException | None = None,
) -> tuple[MagicMock, MagicMock, MagicMock, dict[str, ModuleType]]:
    """Inject minimal google.* modules so append_contact_message runs without optional deps."""
    mock_from_file = MagicMock(name="from_service_account_file")
    mock_creds = MagicMock()
    mock_from_file.return_value = mock_creds

    mock_append = MagicMock(name="append")
    if execute_side_effect is not None:
        mock_append.return_value.execute.side_effect = execute_side_effect
    else:
        mock_append.return_value.execute.return_value = {"updates": {"updatedRows": 1}}

    mock_service = MagicMock(name="sheets_service")
    mock_service.spreadsheets.return_value.values.return_value.append = mock_append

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
    return mock_build, mock_from_file, mock_append, fake_modules


@pytest.fixture
def sample_record() -> ContactRecord:
    return ContactRecord(
        name="Phase 8.3.2 Test",
        email="verify@example.com",
        message="Mocked append verification row.",
        submitted_at=datetime(2026, 3, 15, 9, 0, 0, tzinfo=timezone.utc),
    )


def test_append_contact_message_success(sample_record: ContactRecord) -> None:
    _mock_build, mock_from_file, append_mock, fake_modules = _install_fake_google_client()

    with patch.dict(sys.modules, fake_modules):
        google_sheets_contact.append_contact_message(
            spreadsheet_id="contact-spreadsheet-id",
            credentials_path="/path/hrs-contact-writer.json",
            name=sample_record.name,
            email=sample_record.email,
            message=sample_record.message,
            submitted_at=sample_record.submitted_at,
        )

    mock_from_file.assert_called_once_with(
        "/path/hrs-contact-writer.json",
        scopes=["https://www.googleapis.com/auth/spreadsheets"],
    )

    append_mock.assert_called_once_with(
        spreadsheetId="contact-spreadsheet-id",
        range=EXPECTED_APPEND_RANGE,
        valueInputOption="USER_ENTERED",
        insertDataOption="INSERT_ROWS",
        body={
            "values": [
                [
                    "Phase 8.3.2 Test",
                    "verify@example.com",
                    "Mocked append verification row.",
                    "2026-03-15 09:00:00 UTC",
                ]
            ]
        },
    )


def test_append_contact_message_google_api_error_propagates(sample_record: ContactRecord) -> None:
    _mock_build, _mock_from_file, append_mock, fake_modules = _install_fake_google_client(
        execute_side_effect=RuntimeError("Google API simulated failure")
    )

    with patch.dict(sys.modules, fake_modules):
        with pytest.raises(RuntimeError, match="Google API simulated failure"):
            google_sheets_contact.append_contact_message(
                spreadsheet_id="contact-spreadsheet-id",
                credentials_path="/path/hrs-contact-writer.json",
                name=sample_record.name,
                email=sample_record.email,
                message=sample_record.message,
                submitted_at=sample_record.submitted_at,
            )

    append_mock.assert_called_once()


import importlib.util


@pytest.mark.skipif(
    importlib.util.find_spec("google") is not None,
    reason="Optional google deps are installed (live CMS environment)",
)
def test_append_contact_message_missing_google_dependencies() -> None:
    saved = {
        k: sys.modules[k]
        for k in list(sys.modules)
        if k == "google" or k.startswith("google.") or k.startswith("googleapiclient")
    }
    for key in list(saved):
        sys.modules.pop(key, None)

    try:
        with pytest.raises(RuntimeError, match="optional deps"):
            google_sheets_contact.append_contact_message(
                spreadsheet_id="id",
                credentials_path="/path.json",
                name="A",
                email="a@b.com",
                message="m",
                submitted_at=datetime.now(timezone.utc),
            )
    finally:
        sys.modules.update(saved)


@patch("integrations.google_sheets_contact.append_contact_message")
def test_google_sheets_contact_storage_forwards_contact_settings(
    mock_append: MagicMock,
    sample_record: ContactRecord,
) -> None:
    storage = GoogleSheetsContactStorage(
        "writer-spreadsheet-id",
        "/home/user/.config/hrs-portfolio/hrs-contact-writer.json",
    )
    storage.append(sample_record)

    mock_append.assert_called_once_with(
        spreadsheet_id="writer-spreadsheet-id",
        credentials_path="/home/user/.config/hrs-portfolio/hrs-contact-writer.json",
        name=sample_record.name,
        email=sample_record.email,
        message=sample_record.message,
        submitted_at=sample_record.submitted_at,
    )


@patch("integrations.google_sheets_contact.append_contact_message", side_effect=RuntimeError("append failed"))
def test_google_sheets_contact_storage_propagates_api_errors(sample_record: ContactRecord) -> None:
    storage = GoogleSheetsContactStorage("id", "/path.json")
    with pytest.raises(RuntimeError, match="append failed"):
        storage.append(sample_record)


def test_worksheet_name_matches_schema() -> None:
    """Documented tab: Contact Messages; columns A–D = Name, Email, Message, Submitted At."""
    assert EXPECTED_APPEND_RANGE.startswith("Contact Messages!")
    assert EXPECTED_APPEND_RANGE.endswith("A:D")