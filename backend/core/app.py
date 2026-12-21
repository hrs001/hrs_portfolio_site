from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.v1.router import api_v1_router
from core.lifespan import cms_cache_lifespan
from core.settings import get_settings

PRODUCTION_FRONTEND_ORIGIN = "https://hrs001portfoliosite.vercel.app"
# Matches Vercel preview hosts such as:
# https://hrs001portfoliosite-8d71fzyl2-hrs-portfolio.vercel.app
# https://hrs001portfoliosite-git-main-hrs-portfolio.vercel.app
VERCEL_PREVIEW_ORIGIN_REGEX = (
    r"^https://hrs001portfoliosite-[a-z0-9-]+-hrs-portfolio\.vercel\.app$"
)


def create_app(*, lifespan=None) -> FastAPI:
    settings = get_settings()
    expose_openapi = settings.app_debug
    app = FastAPI(
        title="HRS Portfolio API",
        version="0.1.0",
        debug=settings.app_debug,
        docs_url="/docs" if expose_openapi else None,
        redoc_url="/redoc" if expose_openapi else None,
        openapi_url="/openapi.json" if expose_openapi else None,
        lifespan=lifespan if lifespan is not None else cms_cache_lifespan,
    )

    allowed_origins = list(
        dict.fromkeys([*settings.cors_origins_list, PRODUCTION_FRONTEND_ORIGIN])
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_origin_regex=VERCEL_PREVIEW_ORIGIN_REGEX,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    app.include_router(api_v1_router, prefix="/api/v1")

    return app