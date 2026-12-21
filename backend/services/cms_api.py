"""Serve approved portfolio API payloads from ``CmsContentSnapshot``."""

from __future__ import annotations

from schemas.beyond import (
    BeyondContactInfo,
    BeyondExperienceBackground,
    BeyondResponse,
    TerminalClosing,
)
from schemas.cms_content import (
    BeyondSectionConfigItem,
    CmsContentSnapshot,
    FeaturedWorkContent,
    HeroContent,
    JourneyContent,
    NavigationContent,
    ProfileOverviewContent,
)
from schemas.profile import (
    ProfileComponents,
    ProfileResponse,
    ProfileSocialLinkItem,
    ProfileSocialLinksComponent,
)
from schemas.projects import ProjectPublic, ProjectRecord, record_to_public
from services.projects_service import (
    _archive_sort_key,
    _featured_sort_key,
    _normalize_string_list,
    is_publication_valid,
)


def _clean_url(value: str | None) -> str | None:
    if value is None:
        return None
    trimmed = value.strip()
    return trimmed if trimmed else None


def normalize_profile_components(raw: ProfileComponents) -> ProfileComponents:
    resume = raw.resume
    if resume is not None and not _clean_url(resume.file_url):
        resume = None

    social_items: list[ProfileSocialLinkItem] = []
    if raw.social_links is not None:
        for item in raw.social_links.items:
            url = _clean_url(item.url)
            if not url:
                continue
            social_items.append(item.model_copy(update={"url": url}))

    social_links = ProfileSocialLinksComponent(items=social_items) if social_items else None

    availability = raw.availability
    if availability is not None:
        status_text = availability.status.strip()
        if not status_text:
            availability = None
        else:
            detail = availability.detail.strip() if availability.detail else None
            availability = availability.model_copy(
                update={"status": status_text, "detail": detail or None}
            )

    contact_cta = raw.contact_cta
    if contact_cta is not None:
        href = _clean_url(contact_cta.href)
        if not href:
            contact_cta = None
        else:
            label = contact_cta.label.strip() or "Contact"
            contact_cta = contact_cta.model_copy(update={"href": href, "label": label})

    return ProfileComponents(
        resume=resume,
        social_links=social_links,
        availability=availability,
        contact_cta=contact_cta,
    )


def published_project_records(snapshot: CmsContentSnapshot) -> list[ProjectRecord]:
    return [record for record in snapshot.projects if is_publication_valid(record)]


def to_public_project(record: ProjectRecord) -> ProjectPublic:
    normalized = record.model_copy(
        update={
            "categories": _normalize_string_list(record.categories),
            "technologies": _normalize_string_list(record.technologies),
        }
    )
    return record_to_public(normalized)


def list_archive_projects(snapshot: CmsContentSnapshot) -> list[ProjectPublic]:
    items = [to_public_project(record) for record in published_project_records(snapshot)]
    items.sort(key=_archive_sort_key)
    return items


def list_featured_projects(snapshot: CmsContentSnapshot) -> list[ProjectPublic]:
    if not snapshot.section_visibility.work:
        return []
    items = [
        to_public_project(record)
        for record in published_project_records(snapshot)
        if record.featured
    ]
    items.sort(key=_featured_sort_key)
    return items


def get_published_project(
    snapshot: CmsContentSnapshot,
    project_id: str,
) -> ProjectPublic | None:
    for record in published_project_records(snapshot):
        if record.project_id == project_id:
            return to_public_project(record)
    return None


def get_navigation(snapshot: CmsContentSnapshot) -> NavigationContent:
    return snapshot.navigation


def get_hero(snapshot: CmsContentSnapshot) -> HeroContent | None:
    if not snapshot.section_visibility.hero:
        return None
    return snapshot.hero


def get_profile_response(snapshot: CmsContentSnapshot) -> ProfileResponse | None:
    if not snapshot.section_visibility.profile:
        return None
    return ProfileResponse(
        components=normalize_profile_components(snapshot.profile_components)
    )


def get_profile_overview(snapshot: CmsContentSnapshot) -> ProfileOverviewContent | None:
    if not snapshot.section_visibility.profile:
        return None
    return snapshot.profile_overview


def get_featured_work(snapshot: CmsContentSnapshot) -> FeaturedWorkContent | None:
    if not snapshot.section_visibility.work:
        return None
    return snapshot.featured_work


def get_journey(snapshot: CmsContentSnapshot) -> JourneyContent | None:
    if not snapshot.section_visibility.journey:
        return None
    return snapshot.journey


def _experience_background_from_config(
    items: list[BeyondSectionConfigItem],
) -> BeyondExperienceBackground | None:
    for item in items:
        if item.config_key.strip() != "experience_background_image":
            continue
        url = item.image_url.strip() or None
        return BeyondExperienceBackground(
            image_url=url,
            image_alt=item.image_alt.strip(),
        )
    return None


def get_beyond(snapshot: CmsContentSnapshot) -> BeyondResponse | None:
    if not snapshot.section_visibility.beyond and not snapshot.section_visibility.contact:
        return None
    if snapshot.beyond is None:
        base = BeyondResponse(
            philosophy=[],
            interests=[],
            inspiration=[],
            contact=BeyondContactInfo(email=None, methods=[]),
            social_links=[],
            personal_resources=[],
            terminal_closing=TerminalClosing(sign_off="", command_line=""),
        )
    else:
        base = snapshot.beyond
    experience_background = None
    if snapshot.section_visibility.beyond:
        experience_background = _experience_background_from_config(
            snapshot.beyond_section_config,
        )
    contact_section_intro = (
        snapshot.contact_section_intro if snapshot.section_visibility.contact else None
    )
    return base.model_copy(
        update={
            "experience_background": experience_background,
            "contact_section_intro": contact_section_intro,
        },
    )