"""Process-wide CMS content cache singleton."""

from __future__ import annotations

from core.content_cache import ContentCache

_cache: ContentCache | None = None


def get_content_cache() -> ContentCache:
    global _cache
    if _cache is None:
        _cache = ContentCache()
    return _cache


def reset_content_cache_for_tests() -> None:
    """Clear the singleton between tests."""
    global _cache
    _cache = None