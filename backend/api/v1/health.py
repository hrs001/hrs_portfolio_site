from fastapi import APIRouter, Depends

from core.cms_deps import get_content_cache
from core.content_cache import ContentCache
from schemas.health import ContentCacheHealth, HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check(cache: ContentCache = Depends(get_content_cache)) -> HealthResponse:
    status_info = cache.get_status()
    return HealthResponse(
        status="ok",
        content_cache=ContentCacheHealth(
            ready=status_info.ready,
            last_refresh_attempt_at=status_info.last_refresh_attempt_at,
            last_refresh_success_at=status_info.last_refresh_success_at,
            last_refresh_succeeded=status_info.last_refresh_succeeded,
            last_error=status_info.last_error,
        ),
    )