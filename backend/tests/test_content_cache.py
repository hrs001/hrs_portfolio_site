"""ContentCache storage and concurrency (Phase 8.3.5)."""

from __future__ import annotations

import threading
from datetime import datetime, timezone

from core.content_cache import ContentCache
from schemas.cms_content import NavigationContent
from tests.test_content_pipeline import _minimal_valid_workbook
from services.content_pipeline import run_content_pipeline


def _snapshot_from_fixture():
    result = run_content_pipeline(_minimal_valid_workbook())
    assert result.ok and result.snapshot is not None
    return result.snapshot


def test_initial_cache_not_ready() -> None:
    cache = ContentCache()
    assert cache.is_ready() is False
    assert cache.get_snapshot() is None
    status = cache.get_status()
    assert status.ready is False
    assert status.last_refresh_attempt_at is None
    assert status.last_refresh_success_at is None


def test_publish_makes_cache_ready() -> None:
    cache = ContentCache()
    snapshot = _snapshot_from_fixture()
    now = datetime(2026, 3, 15, 12, 0, 0, tzinfo=timezone.utc)
    cache.publish_snapshot(snapshot, attempted_at=now, duration_ms=12.5, pipeline_issue_count=2)
    assert cache.is_ready() is True
    assert cache.get_snapshot() is snapshot
    status = cache.get_status()
    assert status.last_refresh_succeeded is True
    assert status.last_refresh_success_at == now
    assert status.last_duration_ms == 12.5
    assert status.pipeline_issue_count == 2
    assert status.last_error is None


def test_failed_attempt_preserves_last_known_good() -> None:
    cache = ContentCache()
    first = _snapshot_from_fixture()
    second = first.model_copy(
        update={"navigation": NavigationContent(brand_name="Replaced Brand")}
    )
    now = datetime(2026, 3, 15, 12, 0, 0, tzinfo=timezone.utc)
    cache.publish_snapshot(first, attempted_at=now, duration_ms=1.0)
    cache.record_failed_attempt(
        attempted_at=now,
        duration_ms=2.0,
        error_message="pipeline failed",
        pipeline_issue_count=3,
    )
    assert cache.get_snapshot() is first
    assert cache.get_snapshot() is not second
    assert cache.is_ready() is True
    status = cache.get_status()
    assert status.last_refresh_succeeded is False
    assert status.last_error == "pipeline failed"
    assert status.pipeline_issue_count == 3
    assert status.last_refresh_success_at == now


def test_atomic_replacement_under_concurrent_reads() -> None:
    cache = ContentCache()
    snapshot_a = _snapshot_from_fixture()
    snapshot_b = snapshot_a.model_copy(
        update={"navigation": NavigationContent(brand_name="Brand-B")}
    )
    stop = threading.Event()
    seen_brands: set[str] = set()
    lock = threading.Lock()

    def reader() -> None:
        while not stop.is_set():
            snap = cache.get_snapshot()
            if snap is not None:
                with lock:
                    seen_brands.add(snap.navigation.brand_name)

    threads = [threading.Thread(target=reader) for _ in range(8)]
    for thread in threads:
        thread.start()

    now = datetime(2026, 3, 15, 12, 0, 0, tzinfo=timezone.utc)
    cache.publish_snapshot(snapshot_a, attempted_at=now, duration_ms=1.0)
    cache.publish_snapshot(snapshot_b, attempted_at=now, duration_ms=1.0)
    stop.set()
    for thread in threads:
        thread.join(timeout=2.0)

    assert seen_brands.issubset({"Test Brand", "Brand-B"})