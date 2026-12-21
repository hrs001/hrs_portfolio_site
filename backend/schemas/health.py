from datetime import datetime

from pydantic import BaseModel


class ContentCacheHealth(BaseModel):
    ready: bool
    last_refresh_attempt_at: datetime | None = None
    last_refresh_success_at: datetime | None = None
    last_refresh_succeeded: bool | None = None
    last_error: str | None = None


class HealthResponse(BaseModel):
    status: str
    content_cache: ContentCacheHealth | None = None