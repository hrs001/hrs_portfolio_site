from functools import lru_cache

from core.settings import get_settings
from services.contact_rate_limiter import InMemoryRateLimiter
from services.projects_service import ProjectsService, get_projects_service as _get_projects_service
from services.contact_service import ContactService
from services.contact_storage import build_contact_storage
from services.email_notifier import build_email_notifier


@lru_cache
def get_contact_service() -> ContactService:
    settings = get_settings()
    storage = build_contact_storage(
        settings.contact_storage_mode,
        settings.contact_spreadsheet_id,
        settings.contact_service_account_credentials_path,
    )
    notifier = build_email_notifier(
        settings.smtp_host,
        settings.smtp_port,
        settings.smtp_username,
        settings.smtp_password,
        settings.contact_notify_email,
        settings.contact_notify_from_email,
    )
    limiter = InMemoryRateLimiter(
        settings.contact_rate_limit_max,
        settings.contact_rate_limit_window_seconds,
    )
    return ContactService(storage, notifier, limiter)


def get_projects_service() -> ProjectsService:
    return _get_projects_service()