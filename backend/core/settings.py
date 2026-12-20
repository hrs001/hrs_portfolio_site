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

    google_spreadsheet_id: str | None = None
    google_service_account_credentials_path: str | None = None
    contact_storage_mode: str = "memory"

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