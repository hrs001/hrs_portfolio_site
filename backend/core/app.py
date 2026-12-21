from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.v1.router import api_v1_router
from core.lifespan import cms_cache_lifespan
from core.settings import get_settings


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

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["*"],
    )

    app.include_router(api_v1_router, prefix="/api/v1")

    return app