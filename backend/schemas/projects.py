from typing import Literal

from pydantic import BaseModel, Field, field_validator

VisibilityStatus = Literal["SHOW", "HIDE", "DRAFT"]


class ProjectRecord(BaseModel):
    """Raw project row as stored in snapshot / future Sheets cache."""

    project_id: str
    title: str
    short_description: str
    visibility_status: VisibilityStatus
    archive_sort_order: int
    categories: list[str] = Field(default_factory=list)
    technologies: list[str] = Field(default_factory=list)
    featured: bool = False
    featured_sort_order: int | None = None
    year: int | None = None
    thumbnail_url: str | None = None
    overview: str | None = None
    objectives: list[str] = Field(default_factory=list)
    key_features: list[str] = Field(default_factory=list)
    outcomes: list[str] = Field(default_factory=list)
    github_url: str | None = None
    demo_url: str | None = None
    problem_statement: str | None = None


class ProjectPublic(BaseModel):
    """Published project exposed via public API (visibility already enforced)."""

    project_id: str
    title: str
    short_description: str
    categories: list[str]
    technologies: list[str]
    archive_sort_order: int
    featured: bool = False
    featured_sort_order: int | None = None
    year: int | None = None
    thumbnail_url: str | None = None
    overview: str | None = None
    objectives: list[str] = Field(default_factory=list)
    key_features: list[str] = Field(default_factory=list)
    outcomes: list[str] = Field(default_factory=list)
    github_url: str | None = None
    demo_url: str | None = None
    problem_statement: str | None = None


class ProjectListResponse(BaseModel):
    items: list[ProjectPublic]


def record_to_public(record: ProjectRecord) -> ProjectPublic:
    return ProjectPublic(
        project_id=record.project_id,
        title=record.title.strip(),
        short_description=record.short_description.strip(),
        categories=record.categories,
        technologies=record.technologies,
        archive_sort_order=record.archive_sort_order,
        featured=record.featured,
        featured_sort_order=record.featured_sort_order,
        year=record.year,
        thumbnail_url=record.thumbnail_url,
        overview=record.overview,
        objectives=record.objectives,
        key_features=record.key_features,
        outcomes=record.outcomes,
        github_url=record.github_url,
        demo_url=record.demo_url,
        problem_statement=record.problem_statement,
    )


class ProjectsSnapshotFile(BaseModel):
    projects: list[ProjectRecord]

    @field_validator("projects")
    @classmethod
    def ensure_list(cls, value: list[ProjectRecord]) -> list[ProjectRecord]:
        return value