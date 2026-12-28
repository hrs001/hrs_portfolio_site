from functools import lru_cache

from pydantic import computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    app_debug: bool = True
    cors_origins: str = "http://localhost:5173"

    # CMS Reader (Phase 8 cache) — HRS_Portfolio_CMS + hrs-cms-reader SA
    google_spreadsheet_id: str | None = None
    google_service_account_credentials_path: str | None = None

    content_refresh_interval_seconds: int = 60
    content_scheduler_enabled: bool = True
    content_scheduler_leader: bool = True

    # Central JSON snapshot publishing (Vercel Blob) & visitor sync coordination
    blob_read_write_token: str | None = None
    blob_prefix: str = "cms"
    blob_latest_max_age_seconds: int = 60
    blob_snapshot_max_age_seconds: int = 31536000
    blob_max_retained_snapshots: int = 5
    cms_sync_cooldown_seconds: int = 300
    cms_activate_rate_limit_max: int = 30
    cms_activate_rate_limit_window_seconds: int = 60
    cms_admin_token: str | None = None

    contact_storage_mode: str = "memory"
    # Contact Writer — HRS_Portfolio_Contact_Messages + hrs-contact-writer SA
    contact_spreadsheet_id: str | None = None
    contact_service_account_credentials_path: str | None = None

    contact_rate_limit_max: int = 5
    contact_rate_limit_window_seconds: int = 3600

    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_username: str | None = None
    smtp_password: str | None = None
    contact_notify_email: str | None = None
    contact_notify_from_email: str | None = None

    @computed_field  # type: ignore[prop-decorator]
    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()