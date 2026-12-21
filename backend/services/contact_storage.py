import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

logger = logging.getLogger(__name__)


@dataclass
class ContactRecord:
    name: str
    email: str
    message: str
    submitted_at: datetime


class ContactStorage(ABC):
    @abstractmethod
    def append(self, record: ContactRecord) -> None:
        pass


class InMemoryContactStorage(ContactStorage):
    def __init__(self) -> None:
        self.messages: list[ContactRecord] = []

    def append(self, record: ContactRecord) -> None:
        self.messages.append(record)
        logger.info("Contact message stored in memory for %s", record.email)


class GoogleSheetsContactStorage(ContactStorage):
    """Appends rows to the Contact Messages worksheet via integrations layer."""

    def __init__(self, spreadsheet_id: str, credentials_path: str) -> None:
        self._spreadsheet_id = spreadsheet_id
        self._credentials_path = str(Path(credentials_path).expanduser())

    def append(self, record: ContactRecord) -> None:
        from integrations.google_sheets_contact import append_contact_message

        append_contact_message(
            spreadsheet_id=self._spreadsheet_id,
            credentials_path=self._credentials_path,
            name=record.name,
            email=record.email,
            message=record.message,
            submitted_at=record.submitted_at,
        )


def build_contact_storage(mode: str, spreadsheet_id: str | None, credentials_path: str | None) -> ContactStorage:
    if mode == "google_sheets" and spreadsheet_id and credentials_path:
        return GoogleSheetsContactStorage(spreadsheet_id, credentials_path)
    return InMemoryContactStorage()