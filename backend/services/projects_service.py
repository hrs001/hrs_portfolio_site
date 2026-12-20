import json
import logging
from functools import lru_cache
from pathlib import Path

from schemas.projects import ProjectPublic, ProjectRecord, ProjectsSnapshotFile, record_to_public

logger = logging.getLogger(__name__)

DEFAULT_SNAPSHOT_PATH = Path(__file__).resolve().parent.parent / "data" / "projects_snapshot.json"


def _normalize_string_list(values: list[str]) -> list[str]:
    return [item.strip() for item in values if item and item.strip()]


def is_publication_valid(record: ProjectRecord) -> bool:
    if record.visibility_status != "SHOW":
        return False
    if not record.project_id.strip():
        return False
    if not record.title.strip():
        return False
    if not record.short_description.strip():
        return False
    if len(_normalize_string_list(record.categories)) < 1:
        return False
    if len(_normalize_string_list(record.technologies)) < 1:
        return False
    return True


def publication_failure_reason(record: ProjectRecord) -> str | None:
    if record.visibility_status != "SHOW":
        return f"visibility_status={record.visibility_status}"
    if not record.project_id.strip():
        return "missing project_id"
    if not record.title.strip():
        return "missing title"
    if not record.short_description.strip():
        return "missing short_description"
    if len(_normalize_string_list(record.categories)) < 1:
        return "missing category"
    if len(_normalize_string_list(record.technologies)) < 1:
        return "missing technologies"
    return None


def _archive_sort_key(project: ProjectPublic) -> tuple[int, str, str]:
    return (project.archive_sort_order, project.title.lower(), project.project_id)


def _featured_sort_key(project: ProjectPublic) -> tuple[int, str, str]:
    order = project.featured_sort_order if project.featured_sort_order is not None else 10_000
    return (order, project.title.lower(), project.project_id)


class ProjectsService:
    def __init__(self, snapshot_path: Path) -> None:
        self._snapshot_path = snapshot_path
        self._records: list[ProjectRecord] = self._load_records()

    def _load_records(self) -> list[ProjectRecord]:
        raw = json.loads(self._snapshot_path.read_text(encoding="utf-8"))
        payload = ProjectsSnapshotFile.model_validate(raw)
        return payload.projects

    def reload(self) -> None:
        self._records = self._load_records()

    def _published_public(self) -> list[ProjectPublic]:
        published: list[ProjectPublic] = []
        for record in self._records:
            reason = publication_failure_reason(record)
            if reason:
                if record.visibility_status == "SHOW":
                    logger.warning(
                        "Excluding invalid published project %s: %s",
                        record.project_id or "<unknown>",
                        reason,
                    )
                continue
            normalized = record.model_copy(
                update={
                    "categories": _normalize_string_list(record.categories),
                    "technologies": _normalize_string_list(record.technologies),
                }
            )
            published.append(record_to_public(normalized))
        return published

    def list_archive_projects(self) -> list[ProjectPublic]:
        items = self._published_public()
        items.sort(key=_archive_sort_key)
        return items

    def list_featured_projects(self) -> list[ProjectPublic]:
        items = [p for p in self._published_public() if p.featured]
        items.sort(key=_featured_sort_key)
        return items

    def get_published_project(self, project_id: str) -> ProjectPublic | None:
        for project in self._published_public():
            if project.project_id == project_id:
                return project
        return None


def load_projects_service(snapshot_path: Path | None = None) -> ProjectsService:
    return ProjectsService(snapshot_path or DEFAULT_SNAPSHOT_PATH)


@lru_cache
def get_projects_service() -> ProjectsService:
    return load_projects_service(DEFAULT_SNAPSHOT_PATH)


def clear_projects_service_cache() -> None:
    get_projects_service.cache_clear()