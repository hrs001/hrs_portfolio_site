"""Append contact messages to the Contact Messages worksheet.

Requires optional dependencies: google-auth, google-api-python-client.
Install with: pip install hrs-portfolio-backend[google]
"""

from datetime import datetime
from typing import Any


def append_contact_message(
    *,
    spreadsheet_id: str,
    credentials_path: str,
    name: str,
    email: str,
    message: str,
    submitted_at: datetime,
) -> None:
    try:
        from google.oauth2 import service_account
        from googleapiclient.discovery import build
    except ImportError as exc:
        raise RuntimeError(
            "Google Sheets support requires optional deps: pip install -e '.[google]'"
        ) from exc

    scopes = ["https://www.googleapis.com/auth/spreadsheets"]
    credentials = service_account.Credentials.from_service_account_file(
        credentials_path,
        scopes=scopes,
    )
    service = build("sheets", "v4", credentials=credentials, cache_discovery=False)
    values = [
        [
            name,
            email,
            message,
            submitted_at.strftime("%Y-%m-%d %H:%M:%S UTC"),
        ]
    ]
    body: dict[str, Any] = {"values": values}
    service.spreadsheets().values().append(
        spreadsheetId=spreadsheet_id,
        range="Contact Messages!A:D",
        valueInputOption="USER_ENTERED",
        insertDataOption="INSERT_ROWS",
        body=body,
    ).execute()