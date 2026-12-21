"""
Local API for CMS visual QA — seeds cache from in-memory workbook (no Google Sheets).

Usage (from backend/):
  CONTENT_SCHEDULER_ENABLED=false python -m scripts.run_qa_api
"""

from __future__ import annotations

import os

os.environ.setdefault("CONTENT_SCHEDULER_ENABLED", "false")
os.environ.setdefault(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)

from core.app import create_app
from core.content_runtime import get_content_cache
from core.lifespan import create_cms_lifespan
from core.settings import get_settings
from scripts.qa_cms_workbook import build_qa_visual_workbook
from services.content_refresh import refresh_content_cache


def _qa_refresh_runner(cache, settings):
    del settings

    def _fetch():
        return build_qa_visual_workbook()

    return refresh_content_cache(cache, _fetch)


app = create_app(
    lifespan=create_cms_lifespan(
        refresh_runner=_qa_refresh_runner,
        settings_factory=get_settings,
        cache_factory=get_content_cache,
    ),
)


def main() -> None:
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="info")


if __name__ == "__main__":
    main()