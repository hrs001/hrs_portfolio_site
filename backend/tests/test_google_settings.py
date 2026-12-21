"""CMS vs Contact Google Sheets configuration (Phase 8.3.1)."""

from core.settings import Settings
from services.contact_storage import (
    GoogleSheetsContactStorage,
    InMemoryContactStorage,
    build_contact_storage,
)


def test_cms_and_contact_settings_are_independent_fields() -> None:
    settings = Settings(
        google_spreadsheet_id="cms-sheet-id",
        google_service_account_credentials_path="/path/cms-reader.json",
        contact_spreadsheet_id="contact-sheet-id",
        contact_service_account_credentials_path="/path/contact-writer.json",
        contact_storage_mode="memory",
    )
    assert settings.google_spreadsheet_id == "cms-sheet-id"
    assert settings.google_service_account_credentials_path == "/path/cms-reader.json"
    assert settings.contact_spreadsheet_id == "contact-sheet-id"
    assert settings.contact_service_account_credentials_path == "/path/contact-writer.json"


def test_build_contact_storage_uses_contact_writer_settings_only() -> None:
    storage = build_contact_storage(
        "google_sheets",
        "contact-spreadsheet-abc",
        "/home/user/.config/hrs-portfolio/hrs-contact-writer.json",
    )
    assert isinstance(storage, GoogleSheetsContactStorage)
    assert storage._spreadsheet_id == "contact-spreadsheet-abc"
    assert storage._credentials_path == "/home/user/.config/hrs-portfolio/hrs-contact-writer.json"


def test_google_sheets_mode_falls_back_to_memory_without_contact_config() -> None:
    assert isinstance(build_contact_storage("google_sheets", None, None), InMemoryContactStorage)
    assert isinstance(
        build_contact_storage("google_sheets", "id-only", None),
        InMemoryContactStorage,
    )
    assert isinstance(
        build_contact_storage("google_sheets", None, "/path/key.json"),
        InMemoryContactStorage,
    )


def test_memory_mode_ignores_contact_google_config() -> None:
    storage = build_contact_storage(
        "memory",
        "would-be-contact-id",
        "/would/be/writer.json",
    )
    assert isinstance(storage, InMemoryContactStorage)


def test_cms_credentials_do_not_enable_google_sheets_contact_storage() -> None:
    """Contact append must use contact_* settings, not CMS google_* fields."""
    storage = build_contact_storage(
        "google_sheets",
        spreadsheet_id=None,
        credentials_path=None,
    )
    assert isinstance(storage, InMemoryContactStorage)


def test_deps_contact_storage_uses_contact_settings(monkeypatch) -> None:
    from core import deps
    from core.settings import Settings, get_settings

    get_settings.cache_clear()
    deps.get_contact_service.cache_clear()

    monkeypatch.setattr(
        deps,
        "get_settings",
        lambda: Settings(
            contact_storage_mode="google_sheets",
            google_spreadsheet_id="cms-only-id",
            google_service_account_credentials_path="/cms/reader.json",
            contact_spreadsheet_id="contact-workbook-id",
            contact_service_account_credentials_path="/contact/writer.json",
        ),
    )

    service = deps.get_contact_service()
    storage = service._storage
    assert isinstance(storage, GoogleSheetsContactStorage)
    assert storage._spreadsheet_id == "contact-workbook-id"
    assert storage._credentials_path == "/contact/writer.json"

    deps.get_contact_service.cache_clear()
    get_settings.cache_clear()