"""Public consolidated CMS snapshot, manifest, and visitor activation schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from schemas.beyond import BeyondResponse
from schemas.cms_content import (
    FeaturedWorkContent,
    HeroContent,
    JourneyContent,
    NavigationContent,
    ProfileOverviewContent,
)
from schemas.profile import ProfileResponse
from schemas.projects import ProjectPublic


class PublicPortfolioContent(BaseModel):
    """Normalized public-only CMS content across all portfolio surfaces."""

    navigation: NavigationContent
    hero: HeroContent | None = None
    profile_overview: ProfileOverviewContent | None = None
    profile: ProfileResponse | None = None
    journey: JourneyContent | None = None
    featured_work: FeaturedWorkContent | None = None
    beyond: BeyondResponse | None = None
    projects: list[ProjectPublic] = Field(default_factory=list)
    featured_projects: list[ProjectPublic] = Field(default_factory=list)


class PublicPortfolioSnapshot(BaseModel):
    """Deterministic, immutable public portfolio JSON snapshot."""

    schema_version: Literal[1] = 1
    version: str
    content_hash: str
    content: PublicPortfolioContent


class PublishedSnapshotManifest(BaseModel):
    """Short-lived latest.json pointer manifest referencing an immutable snapshot."""

    schema_version: Literal[1] = 1
    version: str
    content_hash: str
    snapshot_url: str
    published_at: datetime


SyncStatus = Literal[
    "unchanged",
    "published",
    "cooldown",
    "in_progress",
    "unconfigured",
    "failed",
]


class CmsActivateRequest(BaseModel):
    """Lightweight payload sent by Process B when a visitor opens the site."""

    known_version: str | None = Field(default=None, max_length=128)
    force: bool = False


class CmsActivateResponse(BaseModel):
    """Lightweight status returned after waking Render and checking CMS sync."""

    backend_ready: bool
    cms_checked: bool
    sync_status: SyncStatus
    content_changed: bool
    version: str | None = None
    content_hash: str | None = None
    snapshot_url: str | None = None
    cooldown_remaining_seconds: int = 0
