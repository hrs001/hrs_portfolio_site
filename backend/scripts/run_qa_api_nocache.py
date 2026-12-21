"""API with empty CMS cache — for 503 / unavailable UI QA (no Google Sheets)."""

from __future__ import annotations

import os

os.environ.setdefault("CONTENT_SCHEDULER_ENABLED", "false")

from contextlib import asynccontextmanager
from collections.abc import AsyncIterator

from fastapi import FastAPI

from core.app import create_app
from core.content_runtime import get_content_cache, reset_content_cache_for_tests


@asynccontextmanager
async def empty_cache_lifespan(_app: FastAPI) -> AsyncIterator[None]:
    reset_content_cache_for_tests()
    yield


app = create_app(lifespan=empty_cache_lifespan)


def main() -> None:
    import uvicorn

    reset_content_cache_for_tests()
    _ = get_content_cache()
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="warning")


if __name__ == "__main__":
    main()