import logging
import smtplib
from abc import ABC, abstractmethod
from email.message import EmailMessage

from services.contact_storage import ContactRecord

logger = logging.getLogger(__name__)


class EmailNotifier(ABC):
    @abstractmethod
    def notify_owner(self, record: ContactRecord) -> bool:
        pass


class NoOpEmailNotifier(EmailNotifier):
    def notify_owner(self, record: ContactRecord) -> bool:
        logger.info("Email notification skipped (not configured) for contact from %s", record.email)
        return False


class SmtpEmailNotifier(EmailNotifier):
    def __init__(
        self,
        host: str,
        port: int,
        username: str,
        password: str,
        notify_to: str,
        from_address: str,
    ) -> None:
        self._host = host
        self._port = port
        self._username = username
        self._password = password
        self._notify_to = notify_to
        self._from_address = from_address

    def notify_owner(self, record: ContactRecord) -> bool:
        msg = EmailMessage()
        msg["Subject"] = f"Portfolio contact from {record.name}"
        msg["From"] = self._from_address
        msg["To"] = self._notify_to
        msg.set_content(
            f"Name: {record.name}\n"
            f"Email: {record.email}\n"
            f"Submitted: {record.submitted_at.isoformat()}\n\n"
            f"{record.message}"
        )
        try:
            with smtplib.SMTP(self._host, self._port, timeout=15) as smtp:
                smtp.starttls()
                smtp.login(self._username, self._password)
                smtp.send_message(msg)
            return True
        except Exception:
            logger.exception("Failed to send contact notification email")
            return False


def build_email_notifier(
    host: str | None,
    port: int,
    user: str | None,
    password: str | None,
    notify_to: str | None,
    from_address: str | None,
) -> EmailNotifier:
    if host and user and password and notify_to and from_address:
        return SmtpEmailNotifier(host, port, user, password, notify_to, from_address)
    return NoOpEmailNotifier()