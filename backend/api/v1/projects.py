from fastapi import APIRouter, Depends, HTTPException, Query, status

from core.cms_deps import require_cms_snapshot
from schemas.cms_content import CmsContentSnapshot
from schemas.projects import ProjectListResponse, ProjectPublic
from services.cms_api import (
    get_published_project,
    list_archive_projects,
    list_featured_projects,
)

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=ProjectListResponse)
def list_projects(
    featured: bool | None = Query(default=None, description="When true, return featured projects only"),
    snapshot: CmsContentSnapshot = Depends(require_cms_snapshot),
) -> ProjectListResponse:
    if featured is True:
        items = list_featured_projects(snapshot)
    else:
        items = list_archive_projects(snapshot)
    return ProjectListResponse(items=items)


@router.get("/{project_id}", response_model=ProjectPublic)
def get_project(
    project_id: str,
    snapshot: CmsContentSnapshot = Depends(require_cms_snapshot),
) -> ProjectPublic:
    project = get_published_project(snapshot, project_id)
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )
    return project