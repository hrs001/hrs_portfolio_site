import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from core.deps import get_projects_service
from main import app
from services.projects_service import ProjectsService, clear_projects_service_cache

client = TestClient(app)


def _write_snapshot(tmp_path: Path, records: list[dict]) -> Path:
    path = tmp_path / "projects.json"
    path.write_text(json.dumps({"projects": records}), encoding="utf-8")
    return path


def _base_valid(**overrides: object) -> dict:
    data = {
        "project_id": "valid-1",
        "title": "Valid Project",
        "short_description": "Short summary",
        "visibility_status": "SHOW",
        "archive_sort_order": 10,
        "categories": ["Engineering"],
        "technologies": ["Python"],
        "featured": False,
        "featured_sort_order": None,
    }
    data.update(overrides)
    return data


@pytest.fixture
def isolated_projects_service(tmp_path: Path):
    clear_projects_service_cache()

    def override():
        path = _write_snapshot(
            tmp_path,
            [
                _base_valid(project_id="archive-20", archive_sort_order=20, title="B Project"),
                _base_valid(project_id="archive-10", archive_sort_order=10, title="A Project"),
                _base_valid(
                    project_id="featured-1",
                    featured=True,
                    featured_sort_order=2,
                    archive_sort_order=30,
                ),
                _base_valid(
                    project_id="featured-2",
                    featured=True,
                    featured_sort_order=1,
                    archive_sort_order=40,
                ),
                _base_valid(project_id="hidden-1", visibility_status="HIDE"),
                _base_valid(project_id="draft-1", visibility_status="DRAFT"),
                _base_valid(project_id="bad-title", title=""),
                _base_valid(project_id="bad-summary", short_description=""),
                _base_valid(project_id="bad-category", categories=[]),
                _base_valid(project_id="bad-tech", technologies=[]),
            ],
        )
        return ProjectsService(path)

    app.dependency_overrides[get_projects_service] = override
    yield
    app.dependency_overrides.clear()
    clear_projects_service_cache()


def test_list_projects_returns_only_valid_show_records(isolated_projects_service) -> None:
    response = client.get("/api/v1/projects")
    assert response.status_code == 200
    ids = [item["project_id"] for item in response.json()["items"]]
    assert ids == ["archive-10", "archive-20", "featured-1", "featured-2"]
    assert "hidden-1" not in ids
    assert "draft-1" not in ids
    assert "bad-title" not in ids


def test_archive_order_uses_sort_order_then_title(isolated_projects_service) -> None:
    response = client.get("/api/v1/projects")
    titles = [item["title"] for item in response.json()["items"]]
    assert titles.index("A Project") < titles.index("B Project")


def test_featured_filter_and_order(isolated_projects_service) -> None:
    response = client.get("/api/v1/projects", params={"featured": True})
    assert response.status_code == 200
    ids = [item["project_id"] for item in response.json()["items"]]
    assert ids == ["featured-2", "featured-1"]


def test_get_project_returns_published_project(isolated_projects_service) -> None:
    response = client.get("/api/v1/projects/archive-10")
    assert response.status_code == 200
    assert response.json()["project_id"] == "archive-10"


@pytest.mark.parametrize(
    "project_id",
    ["missing", "hidden-1", "draft-1", "bad-title", "bad-category"],
)
def test_get_project_returns_404_for_unpublished_or_invalid(
    isolated_projects_service,
    project_id: str,
) -> None:
    response = client.get(f"/api/v1/projects/{project_id}")
    assert response.status_code == 404


def test_empty_snapshot_returns_empty_list(tmp_path: Path) -> None:
    clear_projects_service_cache()
    path = _write_snapshot(tmp_path, [])

    def override():
        return ProjectsService(path)

    app.dependency_overrides[get_projects_service] = override
    try:
        response = client.get("/api/v1/projects")
        assert response.status_code == 200
        assert response.json()["items"] == []
    finally:
        app.dependency_overrides.clear()
        clear_projects_service_cache()


def test_optional_overview_fields_allowed(isolated_projects_service) -> None:
    response = client.get("/api/v1/projects/archive-10")
    body = response.json()
    assert body["overview"] is None
    assert body["objectives"] == []
    assert body["github_url"] is None


def test_default_snapshot_integration() -> None:
    response = client.get("/api/v1/projects")
    assert response.status_code == 200
    items = response.json()["items"]
    assert len(items) == 3
    assert items[0]["project_id"] == "proj-fixture-01"


def test_health_and_beyond_still_work() -> None:
    assert client.get("/api/v1/health").status_code == 200
    assert client.get("/api/v1/beyond").status_code == 200