"""Mirror of frontend filter OR/AND rules — keeps journey/archive logic documented in pytest."""

from schemas.projects import ProjectRecord
from services.projects_service import is_publication_valid


def _record(**kwargs: object) -> ProjectRecord:
    base = {
        "project_id": "p1",
        "title": "Title",
        "short_description": "Short",
        "visibility_status": "SHOW",
        "archive_sort_order": 1,
        "categories": ["Web"],
        "technologies": ["Python"],
        "featured": False,
    }
    base.update(kwargs)
    return ProjectRecord.model_validate(base)


def test_hide_projects_fail_publication() -> None:
    assert is_publication_valid(_record(visibility_status="HIDE")) is False


def test_draft_projects_fail_publication() -> None:
    assert is_publication_valid(_record(visibility_status="DRAFT")) is False


def test_show_requires_category_and_technology() -> None:
    assert is_publication_valid(_record(categories=[])) is False
    assert is_publication_valid(_record(technologies=[])) is False
    assert is_publication_valid(_record()) is True