"""Consolidated public snapshot fallback and visitor wake-up / CMS sync endpoints."""

from __future__ import annotations

import hmac
from functools import lru_cache

from fastapi import APIRouter, Body, Depends, Header, HTTPException, Request, Response, status

from core.cms_deps import get_content_cache, require_cms_snapshot
from core.content_cache import ContentCache
from core.settings import Settings, get_settings
from schemas.cms_content import CmsContentSnapshot
from schemas.public_snapshot import (
    CmsActivateRequest,
    CmsActivateResponse,
    PublicPortfolioSnapshot,
)
from services.cms_sync_coordinator import CmsSyncCoordinator, get_cms_sync_coordinator
from services.contact_rate_limiter import InMemoryRateLimiter
from services.snapshot_publisher import build_public_portfolio_snapshot

router = APIRouter(tags=["cms-snapshot"])


def _client_key(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    if request.client:
        return request.client.host
    return "unknown"


@lru_cache
def get_activate_rate_limiter() -> InMemoryRateLimiter:
    settings = get_settings()
    return InMemoryRateLimiter(
        settings.cms_activate_rate_limit_max,
        settings.cms_activate_rate_limit_window_seconds,
    )


@router.get("/snapshot", response_model=PublicPortfolioSnapshot)
def read_consolidated_snapshot(
    response: Response,
    cms_snapshot: CmsContentSnapshot = Depends(require_cms_snapshot),
) -> PublicPortfolioSnapshot:
    """Consolidated public portfolio JSON (used as graceful fallback when Blob is unavailable)."""
    public_snapshot, _ = build_public_portfolio_snapshot(cms_snapshot)
    response.headers["Cache-Control"] = "public, max-age=60"
    return public_snapshot


@router.post("/cms/activate", response_model=CmsActivateResponse)
def activate_backend_and_sync_cms(
    request: Request,
    payload: CmsActivateRequest | None = Body(default=None),
    x_cms_admin_token: str | None = Header(default=None, alias="X-CMS-Admin-Token"),
    cache: ContentCache = Depends(get_content_cache),
    settings: Settings = Depends(get_settings),
    coordinator: CmsSyncCoordinator = Depends(get_cms_sync_coordinator),
    rate_limiter: InMemoryRateLimiter = Depends(get_activate_rate_limiter),
) -> CmsActivateResponse:
    """Wake Render and run a locked, cooldown-protected Google Sheets -> Blob sync check."""
    req_body = payload or CmsActivateRequest()

    force_requested = bool(req_body.force)
    admin_authorized = False
    if force_requested:
        configured_token = (settings.cms_admin_token or "").strip()
        provided_token = (x_cms_admin_token or "").strip()
        if not configured_token or not provided_token or not hmac.compare_digest(
            provided_token.encode("utf-8"),
            configured_token.encode("utf-8"),
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Admin token required for forced CMS sync",
            )
        admin_authorized = True

    if not admin_authorized and not rate_limiter.allow(_client_key(request)):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many activation requests. Please try again shortly.",
        )

    return coordinator.activate_and_check(
        known_version=req_body.known_version,
        force=admin_authorized,
        cache=cache,
        settings=settings,
    )
