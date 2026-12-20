from fastapi import APIRouter, Depends, HTTPException, Query, status

from core.deps import get_projects_service
from schemas.projects import ProjectListResponse, ProjectPublic
from services.projects_service import ProjectsService

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=ProjectListResponse)
def list_projects(
    featured: bool | None = Query(default=None, description="When true, return featured projects only"),
    service: ProjectsService = Depends(get_projects_service),
) -> ProjectListResponse:
    if featured is True:
        items = service.list_featured_projects()
    else:
        items = service.list_archive_projects()
    return ProjectListResponse(items=items)


@router.get("/{project_id}", response_model=ProjectPublic)
def get_project(
    project_id: str,
    service: ProjectsService = Depends(get_projects_service),
) -> ProjectPublic:
    project = service.get_published_project(project_id)
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )
    return project