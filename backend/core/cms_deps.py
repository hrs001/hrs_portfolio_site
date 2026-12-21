"""FastAPI dependencies for CMS content cache reads."""

from __future__ import annotations

from fastapi import Depends, HTTPException, Request, status

from core.content_cache import ContentCache
from core.content_runtime import get_content_cache as get_global_content_cache
from schemas.cms_content import CmsContentSnapshot


def get_content_cache(request: Request) -> ContentCache:
    """Return the process-wide cache singleton (aligned with lifespan initialization)."""
    cache = get_global_content_cache()
    request.app.state.content_cache = cache
    return cache


def require_cms_snapshot(
    cache: ContentCache = Depends(get_content_cache),
) -> CmsContentSnapshot:
    if not cache.is_ready():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Content cache is not ready",
        )
    snapshot = cache.get_snapshot()
    if snapshot is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Content cache is not ready",
        )
    return snapshot