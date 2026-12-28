"""Tests for centralized JSON snapshot publishing, visitor wake-up sync, and contact idempotency."""

from __future__ import annotations

from datetime import datetime, timezone
import json
import threading
import time

from fastapi.testclient import TestClient
import httpx

from core.content_cache import ContentCache
from core.content_runtime import get_content_cache
from core.settings import Settings
from integrations.vercel_blob import (
    BlobStorageError,
    InMemoryBlobStore,
    VercelBlobStore,
    sanitize_blob_error,
)
from main import app
from schemas.contact import ContactMessageCreate
from schemas.public_snapshot import PublicPortfolioSnapshot, PublishedSnapshotManifest
from services.cms_sync_coordinator import (
    CmsSyncCoordinator,
    set_cms_sync_coordinator_for_tests,
)
from services.cms_workbook_spec import CMS_REQUIRED_HEADERS
from services.contact_rate_limiter import InMemoryRateLimiter
from services.contact_service import ContactService
from services.contact_storage import InMemoryContactStorage
from services.content_pipeline import run_content_pipeline
from services.content_refresh import ContentRefreshResult, refresh_content_cache
from services.email_notifier import NoOpEmailNotifier
from services.snapshot_publisher import (
    SnapshotPublisher,
    build_public_portfolio_snapshot,
)
from tests.test_content_pipeline import _minimal_valid_workbook, ws


FIXED_TIME = datetime(2026, 12, 29, 0, 0, 0, tzinfo=timezone.utc)


def _build_snapshot_from_workbook(brand_name: str = "Harsh Portfolio"):
    workbook = _minimal_valid_workbook()
    workbook["site_config"] = ws(
        CMS_REQUIRED_HEADERS["site_config"],
        ("header_brand_name", brand_name, "SHOW"),
    )
    result = run_content_pipeline(workbook)
    assert result.ok and result.snapshot is not None
    return workbook, result.snapshot


def test_public_snapshot_excludes_private_or_unpublished_rows_and_hashes_deterministically() -> None:
    workbook, cms_snapshot = _build_snapshot_from_workbook("Harsh Srivastava")
    snap_a, bytes_a = build_public_portfolio_snapshot(cms_snapshot)
    snap_b, bytes_b = build_public_portfolio_snapshot(cms_snapshot)

    assert snap_a.version == snap_b.version
    assert snap_a.content_hash == snap_b.content_hash
    assert bytes_a == bytes_b

    decoded = json.loads(bytes_a.decode("utf-8"))
    assert "visibility_status" not in json.dumps(decoded)
    assert decoded["content"]["navigation"]["brand_name"] == "Harsh Srivastava"
    assert len(decoded["content"]["projects"]) == 1


def test_publisher_skips_upload_when_content_unchanged_and_recovers_after_cold_start() -> None:
    store = InMemoryBlobStore()
    settings = Settings(
        blob_read_write_token="vercel_blob_rw_store123_secretabc",
        blob_prefix="cms",
        blob_latest_max_age_seconds=60,
        blob_snapshot_max_age_seconds=31536000,
    )
    _, cms_snapshot = _build_snapshot_from_workbook("Initial Brand")
    publisher = SnapshotPublisher(store=store)

    # First publish uploads versioned snapshot + latest.json (2 PUT calls)
    first = publisher.sync_snapshot(cms_snapshot, settings, now=FIXED_TIME)
    assert first.outcome == "published"
    assert first.changed is True
    assert len(store.put_calls) == 2
    assert store.put_calls[0].startswith("cms/snapshots/portfolio-")
    assert store.put_calls[1] == "cms/latest.json"

    manifest = PublishedSnapshotManifest.model_validate(store.get_json("cms/latest.json"))
    assert manifest.version == first.version
    assert manifest.snapshot_url == first.snapshot_url

    # Scenario A: Identical content while warm -> 0 new PUT calls
    second = publisher.sync_snapshot(cms_snapshot, settings, now=FIXED_TIME)
    assert second.outcome == "unchanged"
    assert second.changed is False
    assert len(store.put_calls) == 2

    # Scenario C/A: Render cold-starts (fresh SnapshotPublisher with empty RAM) -> reads remote latest.json, 0 uploads!
    cold_publisher = SnapshotPublisher(store=store)
    third = cold_publisher.sync_snapshot(cms_snapshot, settings, now=FIXED_TIME)
    assert third.outcome == "unchanged"
    assert third.changed is False
    assert third.snapshot_url == first.snapshot_url
    assert len(store.put_calls) == 2


def test_publisher_publishes_new_immutable_version_when_sheets_content_changes() -> None:
    store = InMemoryBlobStore()
    settings = Settings(blob_read_write_token="vercel_blob_rw_store123_secretabc")
    _, snap_v1 = _build_snapshot_from_workbook("Brand V1")
    _, snap_v2 = _build_snapshot_from_workbook("Brand V2")

    publisher = SnapshotPublisher(store=store)
    res1 = publisher.sync_snapshot(snap_v1, settings, now=FIXED_TIME)
    res2 = publisher.sync_snapshot(snap_v2, settings, now=FIXED_TIME)

    assert res1.outcome == "published"
    assert res2.outcome == "published"
    assert res1.version != res2.version
    assert res1.snapshot_url != res2.snapshot_url

    latest = PublishedSnapshotManifest.model_validate(store.get_json("cms/latest.json"))
    assert latest.version == res2.version
    assert latest.snapshot_url == res2.snapshot_url


def test_failed_blob_upload_preserves_last_valid_snapshot_and_redacts_token() -> None:
    store = InMemoryBlobStore()
    secret_token = "vercel_blob_rw_store999_supersecrettoken"
    settings = Settings(blob_read_write_token=secret_token)
    _, snap_v1 = _build_snapshot_from_workbook("Stable V1")
    _, snap_v2 = _build_snapshot_from_workbook("Broken Upload V2")

    publisher = SnapshotPublisher(store=store)
    ok_res = publisher.sync_snapshot(snap_v1, settings, now=FIXED_TIME)
    assert ok_res.outcome == "published"

    # Case 1: Versioned snapshot PUT fails -> latest.json must remain pointing to V1
    store.fail_on_put_Substring = "cms/snapshots/"
    fail_res = publisher.sync_snapshot(snap_v2, settings, now=FIXED_TIME)
    assert fail_res.outcome == "failed"
    assert fail_res.version == ok_res.version
    latest_after_snap_fail = PublishedSnapshotManifest.model_validate(
        store.get_json("cms/latest.json")
    )
    assert latest_after_snap_fail.version == ok_res.version
    assert latest_after_snap_fail.snapshot_url == ok_res.snapshot_url

    # Case 2: latest.json PUT fails -> previous latest.json in store stays intact at V1
    store.fail_on_put_Substring = "cms/latest.json"
    fail_latest = publisher.sync_snapshot(snap_v2, settings, now=FIXED_TIME)
    assert fail_latest.outcome == "failed"
    latest_after_manifest_fail = PublishedSnapshotManifest.model_validate(
        store.get_json("cms/latest.json")
    )
    assert latest_after_manifest_fail.version == ok_res.version

    # Verify token sanitization
    leaked = RuntimeError(f"Auth header failed for Bearer {secret_token}")
    sanitized = sanitize_blob_error(leaked, secret_token)
    assert secret_token not in sanitized
    assert "vercel_blob_rw_" not in sanitized


def test_publisher_retains_recent_snapshots_and_cleans_up_older_versions() -> None:
    store = InMemoryBlobStore()
    settings = Settings(
        blob_read_write_token="vercel_blob_rw_store_secret",
        blob_max_retained_snapshots=3,
    )
    publisher = SnapshotPublisher(store=store)

    versions: list[str] = []
    for idx in range(5):
        _, snap = _build_snapshot_from_workbook(f"Edition {idx}")
        res = publisher.sync_snapshot(snap, settings, now=FIXED_TIME)
        assert res.outcome == "published" and res.snapshot_url
        versions.append(res.snapshot_url)

    remaining_urls = {b.url for b in store.list_blobs("cms/snapshots/portfolio-")}
    assert len(remaining_urls) == 3
    # Active (idx 4) and previous (idx 3) are guaranteed retained
    assert versions[-1] in remaining_urls
    assert versions[-2] in remaining_urls


def test_coordinator_concurrency_lock_and_five_minute_cooldown() -> None:
    store = InMemoryBlobStore()
    cache = get_content_cache()
    clock_value = [1000.0]
    fetch_count = [0]
    gate = threading.Event()
    entered = threading.Event()

    current_workbook = [_minimal_valid_workbook()]

    def controlled_refresh(c: ContentCache, s: Settings, **_: object) -> ContentRefreshResult:
        fetch_count[0] += 1
        entered.set()
        gate.wait(timeout=2.0)
        return refresh_content_cache(c, lambda: current_workbook[0])

    settings = Settings(
        google_spreadsheet_id="sheet-123",
        google_service_account_credentials_path="/tmp/fake.json",
        blob_read_write_token="vercel_blob_rw_test_token",
        cms_sync_cooldown_seconds=300,
    )
    coordinator = CmsSyncCoordinator(
        cache=cache,
        publisher=SnapshotPublisher(store=store),
        refresh_runner=controlled_refresh,
        monotonic_clock=lambda: clock_value[0],
    )

    results: dict[str, object] = {}

    def visitor_one() -> None:
        results["v1"] = coordinator.activate_and_check(cache=cache, settings=settings)

    t1 = threading.Thread(target=visitor_one)
    t1.start()
    assert entered.wait(timeout=1.0)

    # Scenario E1: Visitor 2 arrives while Visitor 1's refresh is in flight -> no duplicate fetch!
    v2 = coordinator.activate_and_check(cache=cache, settings=settings)
    assert v2.sync_status == "in_progress"
    assert v2.cms_checked is False
    assert fetch_count[0] == 1

    gate.set()
    t1.join(timeout=2.0)
    v1_resp = results["v1"]
    assert getattr(v1_resp, "sync_status") == "published"
    assert fetch_count[0] == 1

    # Scenario E2: Visitor 3 arrives 45s later (within 300s cooldown) -> instant cooldown response!
    clock_value[0] += 45.0
    v3 = coordinator.activate_and_check(
        known_version="v1-outdated0000",
        cache=cache,
        settings=settings,
    )
    assert v3.sync_status == "cooldown"
    assert v3.backend_ready is True
    assert v3.content_changed is True  # tells stale client about newer version!
    assert v3.cooldown_remaining_seconds == 255
    assert fetch_count[0] == 1

    # Scenario D: Visitor 4 arrives after 301s (cooldown elapsed), content unchanged -> checks Sheets, skips upload
    clock_value[0] += 260.0
    v4 = coordinator.activate_and_check(
        known_version=v3.version,
        cache=cache,
        settings=settings,
    )
    assert v4.sync_status == "unchanged"
    assert v4.content_changed is False
    assert fetch_count[0] == 2
    assert len(store.put_calls) == 2  # Still only initial 2 PUTs!


def test_snapshot_and_activate_api_endpoints_and_admin_force_auth() -> None:
    client = TestClient(app)

    # Cold cache -> GET /api/v1/snapshot returns 503
    assert client.get("/api/v1/snapshot").status_code == 503

    # Populate cache & test GET /api/v1/snapshot fallback endpoint
    _, cms_snapshot = _build_snapshot_from_workbook("API Snapshot Brand")
    get_content_cache().publish_snapshot(
        cms_snapshot,
        attempted_at=FIXED_TIME,
        duration_ms=5.0,
    )

    snap_resp = client.get("/api/v1/snapshot")
    assert snap_resp.status_code == 200
    assert "max-age=60" in snap_resp.headers.get("Cache-Control", "")
    parsed_snap = PublicPortfolioSnapshot.model_validate(snap_resp.json())
    assert parsed_snap.content.navigation.brand_name == "API Snapshot Brand"

    # Visitor activation endpoint without force succeeds
    act_resp = client.post(
        "/api/v1/cms/activate",
        json={"known_version": parsed_snap.version},
    )
    assert act_resp.status_code == 200
    act_body = act_resp.json()
    assert act_body["backend_ready"] is True
    assert act_body["version"] == parsed_snap.version
    assert act_body["content_changed"] is False

    # Forced refresh without admin token -> 403 Forbidden
    forbidden = client.post(
        "/api/v1/cms/activate",
        json={"force": True},
    )
    assert forbidden.status_code == 403


def test_vercel_blob_store_rest_protocol_with_mock_transport() -> None:
    recorded_requests: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        recorded_requests.append(request)
        if request.method == "PUT":
            return httpx.Response(
                200,
                json={
                    "url": f"https://demo.public.blob.vercel-storage.com/{request.url.path.lstrip('/')}",
                    "pathname": request.url.path.lstrip("/"),
                    "uploadedAt": "2026-12-29T00:00:00.000Z",
                },
            )
        if request.method == "GET" and request.url.host == "blob.vercel-storage.com":
            return httpx.Response(
                200,
                json={
                    "blobs": [
                        {
                            "url": "https://demo.public.blob.vercel-storage.com/cms/latest.json",
                            "pathname": "cms/latest.json",
                        }
                    ]
                },
            )
        if request.method == "GET" and "demo.public.blob.vercel-storage.com" in request.url.host:
            return httpx.Response(
                200,
                json={
                    "schema_version": 1,
                    "version": "v1-1234567890ab",
                    "content_hash": "1234567890ab" * 5 + "1234",
                    "snapshot_url": "https://demo.public.blob.vercel-storage.com/cms/snapshots/portfolio-1234567890ab.json",
                    "published_at": "2026-12-29T00:00:00Z",
                },
            )
        if request.method == "POST" and request.url.path == "/delete":
            return httpx.Response(200, json={})
        return httpx.Response(404)

    mock_client = httpx.Client(transport=httpx.MockTransport(handler))
    store = VercelBlobStore(
        token="vercel_blob_rw_demo_secret",
        http_client=mock_client,
    )

    uploaded = store.put_json(
        "cms/snapshots/portfolio-1234567890ab.json",
        b'{"ok":true}',
        cache_control_max_age=31536000,
    )
    assert uploaded.url.endswith("cms/snapshots/portfolio-1234567890ab.json")
    put_req = recorded_requests[0]
    assert put_req.headers["x-api-version"] == "7"
    assert put_req.headers["x-add-random-suffix"] == "0"
    assert put_req.headers["x-allow-overwrite"] == "1"
    assert put_req.headers["x-cache-control-max-age"] == "31536000"

    manifest = store.get_json("cms/latest.json")
    assert manifest is not None
    assert manifest["version"] == "v1-1234567890ab"

    store.delete_blobs([uploaded.url])
    assert recorded_requests[-1].method == "POST"


def test_contact_form_idempotency_prevents_duplicate_messages_on_retry() -> None:
    storage = InMemoryContactStorage()
    limiter = InMemoryRateLimiter(2, 3600)
    service = ContactService(storage, NoOpEmailNotifier(), limiter)

    payload = ContactMessageCreate(
        name="Ada Lovelace",
        email="ada@example.com",
        message="Testing cold-start retry safety.",
    )

    # First submission stores 1 record
    r1 = service.submit(payload, "203.0.113.10", idempotency_key="idem-uuid-001")
    # Two retries with the exact same X-Idempotency-Key do NOT store duplicates or trip rate limit!
    r2 = service.submit(payload, "203.0.113.10", idempotency_key="idem-uuid-001")
    r3 = service.submit(payload, "203.0.113.10", idempotency_key="idem-uuid-001")

    assert r1.stored is True
    assert r2 == r1
    assert r3 == r1
    assert len(storage.messages) == 1

    # A distinct new message with a new idempotency key stores a second record
    second_payload = ContactMessageCreate(
        name="Ada Lovelace",
        email="ada@example.com",
        message="Follow-up distinct message.",
    )
    r4 = service.submit(second_payload, "203.0.113.10", idempotency_key="idem-uuid-002")
    assert r4.stored is True
    assert len(storage.messages) == 2

    # Also verify HTTP header wiring through FastAPI endpoint
    client = TestClient(app)
    http_body = {
        "name": "Grace Hopper",
        "email": "grace@example.com",
        "message": "Endpoint idempotency check",
    }
    res_a = client.post(
        "/api/v1/contact/messages",
        json=http_body,
        headers={"X-Idempotency-Key": "http-idem-123"},
    )
    res_b = client.post(
        "/api/v1/contact/messages",
        json=http_body,
        headers={"X-Idempotency-Key": "http-idem-123"},
    )
    assert res_a.status_code == 200
    assert res_b.status_code == 200
    assert res_a.json() == res_b.json()
