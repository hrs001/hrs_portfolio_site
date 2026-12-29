"""Cache-backed portfolio content API (Phase 8.3.7)."""

from __future__ import annotations

from datetime import datetime, timezone

from fastapi.testclient import TestClient

from core.cms_deps import require_cms_snapshot
from core.content_cache import ContentCache
from core.content_runtime import get_content_cache
from main import app
from tests.cms_api_support import (
    publish_minimal_cms_cache,
    publish_snapshot,
    snapshot_with_sections,
)
from tests.test_content_pipeline import _minimal_valid_workbook
from services.content_pipeline import run_content_pipeline

client = TestClient(app)


def test_content_endpoints_return_503_when_cache_cold() -> None:
    for path in (
        "/api/v1/navigation",
        "/api/v1/hero",
        "/api/v1/profile",
        "/api/v1/profile/overview",
        "/api/v1/featured-work",
        "/api/v1/journey",
        "/api/v1/beyond",
        "/api/v1/projects",
    ):
        assert client.get(path).status_code == 503


def test_cache_ready_returns_navigation_and_hero() -> None:
    publish_minimal_cms_cache()
    nav = client.get("/api/v1/navigation")
    assert nav.status_code == 200
    assert nav.json()["brand_name"] == "Test Brand"
    hero = client.get("/api/v1/hero")
    assert hero.status_code == 200
    assert hero.json()["name"] == "Ada Lovelace"


def test_profile_and_overview_are_distinct() -> None:
    publish_minimal_cms_cache()
    profile = client.get("/api/v1/profile").json()
    overview = client.get("/api/v1/profile/overview").json()
    assert "components" in profile
    assert "identity" in overview
    assert overview["identity"]["name"] == "Ada Lovelace"
    assert overview["introduction"]["profile_content"] == "Unified profile story"
    assert "professional_summary" not in overview["introduction"]
    assert "about_me" not in overview["introduction"]
    assert "ongoing_projects" not in overview["activity"]


def test_featured_work_and_projects_are_distinct() -> None:
    publish_minimal_cms_cache()
    featured_work = client.get("/api/v1/featured-work").json()
    projects = client.get("/api/v1/projects").json()
    assert "intro" in featured_work
    assert "items" in projects
    featured_projects = client.get("/api/v1/projects", params={"featured": True}).json()
    assert featured_projects["items"][0]["project_id"] == "proj-1"


def test_hidden_work_section_returns_404_for_featured_work_and_empty_featured_list() -> None:
    base = run_content_pipeline(_minimal_valid_workbook())
    assert base.snapshot
    snapshot = snapshot_with_sections(work=False)
    publish_snapshot(snapshot)
    assert client.get("/api/v1/featured-work").status_code == 404
    featured = client.get("/api/v1/projects", params={"featured": True})
    assert featured.status_code == 200
    assert featured.json()["items"] == []
    archive = client.get("/api/v1/projects")
    assert archive.status_code == 200
    assert len(archive.json()["items"]) == 1


def test_hidden_section_returns_404() -> None:
    publish_snapshot(snapshot_with_sections(profile=False, journey=False, hero=False))
    assert client.get("/api/v1/profile").status_code == 404
    assert client.get("/api/v1/profile/overview").status_code == 404
    assert client.get("/api/v1/hero").status_code == 404
    assert client.get("/api/v1/journey").status_code == 404


def test_lkg_served_after_failed_refresh_attempt() -> None:
    publish_minimal_cms_cache()
    cache = get_content_cache()
    prior_brand = cache.get_snapshot().navigation.brand_name
    cache.record_failed_attempt(
        attempted_at=datetime(2026, 3, 15, 13, 0, 0, tzinfo=timezone.utc),
        duration_ms=1.0,
        error_message="simulated refresh failure",
    )
    response = client.get("/api/v1/navigation")
    assert response.status_code == 200
    assert response.json()["brand_name"] == prior_brand
    assert cache.get_status().last_error == "simulated refresh failure"


def test_health_reports_cache_metadata_when_ready() -> None:
    publish_minimal_cms_cache()
    body = client.get("/api/v1/health").json()
    assert body["content_cache"]["ready"] is True
    assert body["content_cache"]["last_refresh_success_at"] is not None


def test_dependency_override_for_snapshot() -> None:
    publish_minimal_cms_cache()
    snapshot = get_content_cache().get_snapshot()
    assert snapshot

    def override() -> object:
        return snapshot.model_copy(
            update={"navigation": snapshot.navigation.model_copy(update={"brand_name": "Override"})}
        )

    app.dependency_overrides[require_cms_snapshot] = override
    try:
        assert client.get("/api/v1/navigation").json()["brand_name"] == "Override"
    finally:
        app.dependency_overrides.clear()


def test_contact_endpoint_independent_of_cache() -> None:
    assert client.get("/api/v1/projects").status_code == 503
    response = client.post(
        "/api/v1/contact/messages",
        json={
            "name": "Test User",
            "email": "user@example.com",
            "message": "Hello",
        },
    )
    assert response.status_code == 200