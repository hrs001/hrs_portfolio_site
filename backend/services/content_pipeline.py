"""Map raw CMS worksheets to validated domain snapshots (no Google I/O or HTTP)."""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from urllib.parse import urlsplit

from integrations.google_sheets_cms import CMS_WORKSHEET_NAMES, CmsWorksheetData
from schemas.beyond import (
    BeyondContactInfo,
    BeyondResponse,
    ContactMethodItem,
    InspirationItem,
    InterestItem,
    PersonalResourceItem,
    PhilosophyItem,
    SocialLinkItem,
    TerminalClosing,
)
from schemas.cms_content import (
    BeyondSectionConfigItem,
    CmsContentSnapshot,
    FeaturedAchievementItem,
    FeaturedCertificationItem,
    FeaturedPositionItem,
    FeaturedWorkContent,
    FeaturedWorkIntro,
    HeroBackgroundImage,
    HeroContent,
    JourneyAchievementItem,
    JourneyContent,
    JourneyEducationItem,
    JourneyExperienceItem,
    JourneyExperienceProject,
    JourneyIntroBlock,
    JourneySkillCategoryItem,
    JourneySkillItem,
    NavigationContent,
    NavigationRouteItem,
    NavigationSectionItem,
    ProfileActivityItem,
    ProfileActivityPanels,
    ProfileIdentity,
    ProfileImageBlock,
    ProfileIntroduction,
    ProfileLogoBlock,
    ProfileOverviewContent,
    SectionVisibility,
)
from schemas.profile import (
    ProfileAvailabilityComponent,
    ProfileComponents,
    ProfileContactCtaComponent,
    ProfileResumeComponent,
    ProfileSocialLinkItem,
    ProfileSocialLinksComponent,
)
from schemas.projects import ProjectRecord
from services.cms_row_io import (
    ContentPipelineIssue,
    IssueSeverity,
    is_show,
    merge_child_values,
    optional_str,
    parse_bool,
    parse_int,
    parse_iso_date,
    parse_visibility,
    rows_as_dicts,
    split_bullets,
    split_csv,
    validate_worksheet_headers,
)
from services.cms_workbook_spec import (
    ACTIVITY_LIST_KEYS,
    JOURNEY_INTRO_KEYS,
    PROFILE_COMPONENT_IDS,
    PROFILE_COMPONENT_TYPES,
    PROFILE_FIELD_KEYS,
    SECTION_IDS,
)
from services.projects_service import is_publication_valid, publication_failure_reason
from services.skill_category_defaults import (
    DEFAULT_SKILL_CATEGORIES,
    resolve_legacy_category_id,
)


@dataclass
class ContentPipelineResult:
    ok: bool
    snapshot: CmsContentSnapshot | None
    issues: list[ContentPipelineIssue] = field(default_factory=list)

    @property
    def fatal_issues(self) -> list[ContentPipelineIssue]:
        return [i for i in self.issues if i.severity == IssueSeverity.FATAL]


@dataclass
class _Ctx:
    worksheets: dict[str, CmsWorksheetData]
    issues: list[ContentPipelineIssue]
    section_visibility: dict[str, str] = field(default_factory=dict)
    component_visibility: dict[str, str] = field(default_factory=dict)
    profile_fields: dict[str, str] = field(default_factory=dict)
    duplicate_tracker: dict[str, set[str]] = field(default_factory=dict)


def run_content_pipeline(
    worksheets: dict[str, CmsWorksheetData],
) -> ContentPipelineResult:
    """Transform a full CMS workbook dataset into a validated ``CmsContentSnapshot``."""
    ctx = _Ctx(worksheets=worksheets, issues=[])

    if not _validate_inventory(ctx):
        return ContentPipelineResult(ok=False, snapshot=None, issues=ctx.issues)

    ctx.section_visibility = _parse_sections(ctx)
    sections = SectionVisibility(
        hero=is_show(ctx.section_visibility.get("hero")),
        profile=is_show(ctx.section_visibility.get("profile")),
        journey=is_show(ctx.section_visibility.get("journey")),
        work=is_show(ctx.section_visibility.get("work")),
        beyond=is_show(ctx.section_visibility.get("beyond")),
        contact=is_show(ctx.section_visibility.get("contact")),
    )

    navigation = _build_navigation(ctx)
    _parse_profile_fields(ctx)
    profile_components, component_vis = _build_profile_components(ctx)
    ctx.component_visibility = component_vis

    hero = _build_hero(ctx, sections.hero)
    profile_overview = _build_profile_overview(ctx, sections.profile)
    projects = _build_projects(ctx)
    featured_work = _build_featured_work(ctx, sections.work)
    journey = _build_journey(ctx, sections.journey, projects)
    beyond_config = _build_beyond_section_config(ctx, sections.beyond)
    beyond = _build_beyond_and_contact(ctx, sections, profile_components)

    if any(i.severity == IssueSeverity.FATAL for i in ctx.issues):
        return ContentPipelineResult(ok=False, snapshot=None, issues=ctx.issues)

    snapshot = CmsContentSnapshot(
        section_visibility=sections,
        navigation=navigation,
        hero=hero,
        profile_overview=profile_overview,
        profile_components=profile_components if sections.profile else ProfileComponents(),
        featured_work=featured_work,
        projects=projects,
        journey=journey,
        beyond=beyond,
        beyond_section_config=beyond_config,
    )
    return ContentPipelineResult(ok=True, snapshot=snapshot, issues=ctx.issues)


def _validate_inventory(ctx: _Ctx) -> bool:
    ok = True
    for name in CMS_WORKSHEET_NAMES:
        if name not in ctx.worksheets:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.FATAL,
                    worksheet=name,
                    row_number=None,
                    field=None,
                    code="missing_worksheet",
                    message=f"Required worksheet {name!r} is missing from dataset",
                )
            )
            ok = False
            continue
        ctx.issues.extend(validate_worksheet_headers(name, ctx.worksheets[name]))
    if any(i.severity == IssueSeverity.FATAL for i in ctx.issues):
        return False
    return ok


def _sheet_rows(ctx: _Ctx, worksheet: str) -> list[dict[str, str]]:
    return rows_as_dicts(ctx.worksheets[worksheet])


def _optional_sheet_rows(ctx: _Ctx, worksheet: str) -> list[dict[str, str]]:
    data = ctx.worksheets.get(worksheet)
    if data is None:
        return []
    return rows_as_dicts(data)


def _row_num(data_index: int) -> int:
    return data_index + 2  # header is row 1


def _track_id(
    ctx: _Ctx,
    worksheet: str,
    id_field: str,
    id_value: str,
    row_number: int,
) -> bool:
    trimmed = id_value.strip()
    if not trimmed:
        return False
    seen = ctx.duplicate_tracker.setdefault(worksheet, set())
    if trimmed in seen:
        ctx.issues.append(
            ContentPipelineIssue(
                severity=IssueSeverity.ROW_SKIP,
                worksheet=worksheet,
                row_number=row_number,
                field=id_field,
                code="duplicate_id",
                message=f"Duplicate {id_field} {trimmed!r}",
            )
        )
        return False
    seen.add(trimmed)
    return True


def _parse_sections(ctx: _Ctx) -> dict[str, str]:
    result: dict[str, str] = {}
    for idx, row in enumerate(_sheet_rows(ctx, "sections")):
        row_number = _row_num(idx)
        section_id = row.get("section_id", "").strip()
        if section_id not in SECTION_IDS:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.ROW_SKIP,
                    worksheet="sections",
                    row_number=row_number,
                    field="section_id",
                    code="invalid_section_id",
                    message=f"Unknown section_id {section_id!r}",
                )
            )
            continue
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="sections",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if not _track_id(ctx, "sections", "section_id", section_id, row_number):
            continue
        result[section_id] = visibility or "HIDE"
    return result


def _gate_section(ctx: _Ctx, section_id: str) -> bool:
    return is_show(ctx.section_visibility.get(section_id))


def _build_navigation(ctx: _Ctx) -> NavigationContent:
    brand_name = ""
    for idx, row in enumerate(_sheet_rows(ctx, "site_config")):
        if row.get("config_key", "").strip() != "header_brand_name":
            continue
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="site_config",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if is_show(visibility):
            brand_name = row.get("value", "").strip()

    nav_sections: list[NavigationSectionItem] = []
    section_rows = [
        (idx, row)
        for idx, row in enumerate(_sheet_rows(ctx, "sections"))
        if _gate_section(ctx, row.get("section_id", "").strip())
        and row.get("section_id", "").strip() != "hero"
    ]
    section_rows.sort(key=lambda pair: int(pair[1].get("display_order", "0") or "0"))
    for idx, row in section_rows:
        section_id = row.get("section_id", "").strip()
        label = row.get("nav_label", "").strip() or section_id.title()
        anchor = row.get("anchor_id", "").strip() or section_id
        nav_sections.append(NavigationSectionItem(id=section_id, label=label, anchor=anchor))

    routes: list[NavigationRouteItem] = []
    route_rows: list[tuple[int, dict[str, str]]] = []
    for idx, row in enumerate(_sheet_rows(ctx, "site_routes")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="site_routes",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if is_show(visibility):
            route_rows.append((idx, row))
    route_rows.sort(key=lambda pair: int(pair[1].get("sort_order", "0") or "0"))
    for idx, row in route_rows:
        row_number = _row_num(idx)
        route_id = row.get("route_id", "").strip()
        if not route_id:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.ROW_SKIP,
                    worksheet="site_routes",
                    row_number=row_number,
                    field="route_id",
                    code="missing_route_id",
                    message="route_id is required",
                )
            )
            continue
        if not _track_id(ctx, "site_routes", "route_id", route_id, row_number):
            continue
        routes.append(
            NavigationRouteItem(
                id=route_id,
                label=row.get("label", "").strip(),
                path=row.get("path", "").strip(),
            )
        )

    return NavigationContent(brand_name=brand_name, sections=nav_sections, routes=routes)


def _parse_profile_fields(ctx: _Ctx) -> None:
    if not _gate_section(ctx, "profile"):
        return
    for idx, row in enumerate(_sheet_rows(ctx, "profile_fields")):
        row_number = _row_num(idx)
        field_key = row.get("field_key", "").strip()
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="profile_fields",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if field_key not in PROFILE_FIELD_KEYS:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.ROW_SKIP,
                    worksheet="profile_fields",
                    row_number=row_number,
                    field="field_key",
                    code="invalid_field_key",
                    message=f"Unknown field_key {field_key!r}",
                )
            )
            continue
        if not _track_id(ctx, "profile_fields", "field_key", field_key, row_number):
            continue
        if is_show(visibility):
            ctx.profile_fields[field_key] = row.get("value", "")


def _build_hero(ctx: _Ctx, hero_section_show: bool) -> HeroContent | None:
    if not hero_section_show:
        return None

    name = ctx.profile_fields.get("name", "").strip()
    tagline = ctx.profile_fields.get("tagline", "").strip()
    introduction = ""
    explore = "Explore My Work"
    contact_label = "Get in Touch"
    background = HeroBackgroundImage()

    hero_rows: list[tuple[int, dict[str, str]]] = []
    for idx, row in enumerate(_sheet_rows(ctx, "hero_content")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="hero_content",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if is_show(visibility):
            hero_rows.append((idx, row))

    hero_rows.sort(key=lambda pair: int(pair[1].get("sort_order", "0") or "0"))
    if hero_rows:
        _idx, row = hero_rows[0]
        override = optional_str(row.get("hero_tagline_override", ""))
        if override:
            tagline = override
        introduction = row.get("introduction", "").strip()
        explore = row.get("explore_cta_label", "").strip() or explore
        contact_label = row.get("contact_cta_label", "").strip() or contact_label
        url = optional_str(row.get("background_image_url", ""))
        background = HeroBackgroundImage(
            url=url,
            alt=row.get("background_image_alt", "").strip(),
            object_position=optional_str(row.get("background_object_position", "")),
        )

    return HeroContent(
        name=name,
        tagline=tagline,
        introduction=introduction,
        explore_cta_label=explore,
        contact_cta_label=contact_label,
        background_image=background,
    )


def _build_profile_overview(ctx: _Ctx, profile_show: bool) -> ProfileOverviewContent | None:
    if not profile_show:
        return None

    identity = ProfileIdentity(
        name=ctx.profile_fields.get("name", "").strip(),
        tagline=ctx.profile_fields.get("tagline", "").strip(),
        location=ctx.profile_fields.get("location", "").strip(),
        specialisations=split_csv(ctx.profile_fields.get("specialisations", "")),
    )
    introduction = ProfileIntroduction(
        headline=ctx.profile_fields.get("headline", "").strip(),
        introduction=ctx.profile_fields.get("introduction", "").strip(),
        profile_content=ctx.profile_fields.get("profile_content", "").strip(),
    )

    activity_buckets: dict[str, list[tuple[int, ProfileActivityItem]]] = {
        key: [] for key in ACTIVITY_LIST_KEYS
    }
    for idx, row in enumerate(_sheet_rows(ctx, "profile_activity")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="profile_activity",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if not is_show(visibility):
            continue
        list_key = row.get("list_key", "").strip()
        if list_key not in ACTIVITY_LIST_KEYS:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.ROW_SKIP,
                    worksheet="profile_activity",
                    row_number=row_number,
                    field="list_key",
                    code="invalid_list_key",
                    message=f"Unknown list_key {list_key!r}",
                )
            )
            continue
        entry_id = row.get("entry_id", "").strip()
        if not entry_id:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.ROW_SKIP,
                    worksheet="profile_activity",
                    row_number=row_number,
                    field="entry_id",
                    code="missing_entry_id",
                    message="entry_id is required",
                )
            )
            continue
        item = ProfileActivityItem(
            id=entry_id,
            title=row.get("title", "").strip(),
            detail=optional_str(row.get("detail", "")),
        )
        sort_order, _ = parse_int(
            row.get("sort_order", ""),
            worksheet="profile_activity",
            row_number=row_number,
            field="sort_order",
            required=False,
        )
        activity_buckets[list_key].append((sort_order or 0, item))

    activity = ProfileActivityPanels()
    for list_key in ACTIVITY_LIST_KEYS:
        activity_buckets[list_key].sort(key=lambda pair: pair[0])
        setattr(
            activity,
            list_key,
            [item for _, item in activity_buckets[list_key]],
        )

    image = ProfileImageBlock()
    logo = ProfileLogoBlock()
    for idx, row in enumerate(_sheet_rows(ctx, "profile_media")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="profile_media",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if not is_show(visibility):
            continue
        media_id = row.get("media_id", "").strip()
        block_url = optional_str(row.get("image_url", ""))
        alt = row.get("image_alt", "").strip()
        if media_id == "portrait":
            image = ProfileImageBlock(
                src=block_url,
                alt=alt,
                object_position=optional_str(row.get("object_position", "")),
            )
        elif media_id == "logo":
            logo = ProfileLogoBlock(src=block_url, alt=alt)

    return ProfileOverviewContent(
        identity=identity,
        introduction=introduction,
        activity=activity,
        image=image,
        logo=logo,
    )


def _parse_social_for_surface(
    ctx: _Ctx,
    surface: str,
    *,
    component_show: bool,
    section_show: bool,
) -> list[ProfileSocialLinkItem]:
    if not component_show or not section_show:
        return []
    items: list[ProfileSocialLinkItem] = []
    for idx, row in enumerate(_sheet_rows(ctx, "social_links")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="social_links",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if not is_show(visibility):
            continue
        surfaces = {s.strip() for s in split_csv(row.get("display_surfaces", ""))}
        if surface not in surfaces:
            continue
        url = optional_str(row.get("url", ""))
        if not url:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.ROW_SKIP,
                    worksheet="social_links",
                    row_number=row_number,
                    field="url",
                    code="missing_url",
                    message="social link url is empty",
                )
            )
            continue
        sort_order, so_issue = parse_int(
            row.get("sort_order", ""),
            worksheet="social_links",
            row_number=row_number,
            field="sort_order",
        )
        if so_issue:
            ctx.issues.append(so_issue)
            sort_order = 0
        items.append(
            ProfileSocialLinkItem(
                id=row.get("id", "").strip(),
                platform=row.get("platform", "").strip(),
                label=row.get("label", "").strip(),
                url=url,
                icon=optional_str(row.get("icon", "")),
                sort_order=sort_order or 0,
            )
        )
    items.sort(key=lambda item: (item.sort_order, item.label.lower(), item.id))
    return items


def _primary_resume_url(ctx: _Ctx) -> str | None:
    primary: list[str] = []
    for idx, row in enumerate(_sheet_rows(ctx, "personal_resources")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="personal_resources",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if not is_show(visibility):
            continue
        is_primary, bool_issue = parse_bool(
            row.get("is_primary_resume", ""),
            worksheet="personal_resources",
            row_number=row_number,
            field="is_primary_resume",
        )
        if bool_issue:
            ctx.issues.append(bool_issue)
            continue
        doc_type = row.get("document_type", "").strip()
        if is_primary and doc_type == "resume":
            url = optional_str(row.get("url", ""))
            if url:
                primary.append(url)
    if len(primary) > 1:
        ctx.issues.append(
            ContentPipelineIssue(
                severity=IssueSeverity.FATAL,
                worksheet="personal_resources",
                row_number=None,
                field="is_primary_resume",
                code="multiple_primary_resumes",
                message="At most one SHOW primary resume is allowed",
            )
        )
    return primary[0] if len(primary) == 1 else None


def _build_profile_components(
    ctx: _Ctx,
) -> tuple[ProfileComponents, dict[str, str]]:
    component_visibility: dict[str, str] = {}
    if not _gate_section(ctx, "profile"):
        return ProfileComponents(), component_visibility

    resume: ProfileResumeComponent | None = None
    social: ProfileSocialLinksComponent | None = None
    availability: ProfileAvailabilityComponent | None = None
    contact_cta: ProfileContactCtaComponent | None = None

    resume_component_show = False
    primary_resume_url = _primary_resume_url(ctx)

    for idx, row in enumerate(_sheet_rows(ctx, "profile_components")):
        row_number = _row_num(idx)
        component_id = row.get("component_id", "").strip()
        component_type = row.get("component_type", "").strip()
        if component_id not in PROFILE_COMPONENT_IDS:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.WARNING,
                    worksheet="profile_components",
                    row_number=row_number,
                    field="component_id",
                    code="unknown_component_id",
                    message=f"Unknown component_id {component_id!r}",
                )
            )
            continue
        if component_type not in PROFILE_COMPONENT_TYPES:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.WARNING,
                    worksheet="profile_components",
                    row_number=row_number,
                    field="component_type",
                    code="unknown_component_type",
                    message=f"Unknown component_type {component_type!r}",
                )
            )
            continue
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="profile_components",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        component_visibility[component_id] = visibility or "HIDE"
        if row.get("section_id", "").strip() != "profile":
            continue
        if not is_show(visibility):
            continue

        config_raw = row.get("config_json", "").strip()
        config: dict[str, str] = {}
        if config_raw:
            try:
                parsed = json.loads(config_raw)
                if isinstance(parsed, dict):
                    config = {str(k): str(v) for k, v in parsed.items()}
            except json.JSONDecodeError:
                ctx.issues.append(
                    ContentPipelineIssue(
                        severity=IssueSeverity.ROW_SKIP,
                        worksheet="profile_components",
                        row_number=row_number,
                        field="config_json",
                        code="invalid_config_json",
                        message="config_json must be valid JSON object",
                    )
                )
                continue

        if component_id == "resume":
            resume_component_show = True
            label = config.get("label", "Download Resume")
            if primary_resume_url:
                resume = ProfileResumeComponent(label=label, file_url=primary_resume_url)
        elif component_id == "social_links":
            items = _parse_social_for_surface(
                ctx,
                "profile",
                component_show=True,
                section_show=True,
            )
            if items:
                social = ProfileSocialLinksComponent(items=items)
        elif component_id == "availability":
            status = config.get("status", "").strip()
            if status:
                availability = ProfileAvailabilityComponent(
                    status=status,
                    detail=optional_str(config.get("detail", "")),
                )
        elif component_id == "contact_cta":
            href = optional_str(config.get("href", ""))
            if href:
                contact_cta = ProfileContactCtaComponent(
                    label=config.get("label", "Contact").strip() or "Contact",
                    href=href,
                )

    if resume_component_show and resume is None:
        ctx.issues.append(
            ContentPipelineIssue(
                severity=IssueSeverity.FATAL,
                worksheet="profile_components",
                row_number=None,
                field="resume",
                code="missing_primary_resume",
                message="resume component is SHOW but no primary published resume exists",
            )
        )

    return (
        ProfileComponents(
            resume=resume,
            social_links=social,
            availability=availability,
            contact_cta=contact_cta,
        ),
        component_visibility,
    )


def _child_project_lists(
    ctx: _Ctx,
    worksheet: str,
    project_id: str,
) -> list[str]:
    values: list[tuple[int, str]] = []
    for idx, row in enumerate(_sheet_rows(ctx, worksheet)):
        if row.get("project_id", "").strip() != project_id:
            continue
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet=worksheet,
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if not is_show(visibility):
            continue
        text = row.get("value", "").strip()
        if text:
            order, _ = parse_int(
                row.get("sort_order", ""),
                worksheet=worksheet,
                row_number=row_number,
                field="sort_order",
                required=False,
            )
            values.append((order or 0, text))
    values.sort(key=lambda pair: pair[0])
    return [text for _, text in values]


def _project_links(ctx: _Ctx, project_id: str) -> tuple[str | None, str | None]:
    github: str | None = None
    demo: str | None = None
    for idx, row in enumerate(_sheet_rows(ctx, "project_links")):
        if row.get("project_id", "").strip() != project_id:
            continue
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="project_links",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if not is_show(visibility):
            continue
        kind = row.get("link_kind", "").strip()
        url = optional_str(row.get("url", ""))
        if not url:
            continue
        if kind == "github" and github is None:
            github = url
        elif kind == "demo" and demo is None:
            demo = url
    return github, demo


def _build_projects(ctx: _Ctx) -> list[ProjectRecord]:
    records: list[ProjectRecord] = []
    for idx, row in enumerate(_sheet_rows(ctx, "projects")):
        row_number = _row_num(idx)
        project_id = row.get("project_id", "").strip()
        if not project_id:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.ROW_SKIP,
                    worksheet="projects",
                    row_number=row_number,
                    field="project_id",
                    code="missing_project_id",
                    message="project_id is required",
                )
            )
            continue
        if not _track_id(ctx, "projects", "project_id", project_id, row_number):
            continue
        visibility, vis_issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="projects",
            row_number=row_number,
        )
        if vis_issue:
            ctx.issues.append(vis_issue)
            continue

        archive_order, ao_issue = parse_int(
            row.get("archive_sort_order", ""),
            worksheet="projects",
            row_number=row_number,
            field="archive_sort_order",
        )
        if ao_issue:
            ctx.issues.append(ao_issue)
            continue
        featured, feat_issue = parse_bool(
            row.get("featured", ""),
            worksheet="projects",
            row_number=row_number,
            field="featured",
        )
        if feat_issue:
            ctx.issues.append(feat_issue)
            continue
        featured_sort_raw = row.get("featured_sort_order", "").strip()
        if featured and not featured_sort_raw:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.WARNING,
                    worksheet="projects",
                    row_number=row_number,
                    field="featured_sort_order",
                    code="missing_featured_sort_order",
                    message="featured=TRUE but featured_sort_order is not set",
                )
            )
        featured_order, fso_issue = parse_int(
            featured_sort_raw,
            worksheet="projects",
            row_number=row_number,
            field="featured_sort_order",
            required=False,
        )
        if fso_issue:
            ctx.issues.append(fso_issue)
        year_val: int | None = None
        year_raw = row.get("year", "").strip()
        if year_raw:
            year_parsed, year_issue = parse_int(
                year_raw,
                worksheet="projects",
                row_number=row_number,
                field="year",
                required=False,
            )
            if year_issue:
                ctx.issues.append(year_issue)
            else:
                year_val = year_parsed

        objectives = merge_child_values(
            row.get("objectives", ""),
            _child_project_lists(ctx, "project_objectives", project_id),
        )
        key_features = merge_child_values(
            row.get("key_features", ""),
            _child_project_lists(ctx, "project_key_features", project_id),
        )
        outcomes = merge_child_values(
            row.get("outcomes", ""),
            _child_project_lists(ctx, "project_outcomes", project_id),
        )
        inline_github = optional_str(row.get("github_url", ""))
        inline_demo = optional_str(row.get("demo_url", ""))
        tab_github, tab_demo = _project_links(ctx, project_id)

        record = ProjectRecord(
            project_id=project_id,
            title=row.get("title", ""),
            short_description=row.get("short_description", ""),
            visibility_status=visibility or "HIDE",
            archive_sort_order=archive_order or 0,
            categories=split_csv(row.get("categories", "")),
            technologies=split_csv(row.get("technologies", "")),
            featured=bool(featured),
            featured_sort_order=featured_order,
            year=year_val,
            thumbnail_url=optional_str(row.get("thumbnail_url", "")),
            overview=optional_str(row.get("summary", "")),
            objectives=objectives,
            key_features=key_features,
            outcomes=outcomes,
            github_url=inline_github or tab_github,
            demo_url=inline_demo or tab_demo,
            problem_statement=optional_str(row.get("problem_statement", "")),
        )
        records.append(record)
        if is_show(visibility):
            reason = publication_failure_reason(record)
            if reason:
                ctx.issues.append(
                    ContentPipelineIssue(
                        severity=IssueSeverity.ROW_SKIP,
                        worksheet="projects",
                        row_number=row_number,
                        field=None,
                        code="invalid_publication",
                        message=f"SHOW project {project_id} excluded from publication: {reason}",
                    )
                )
    return records


def _build_featured_work(ctx: _Ctx, work_show: bool) -> FeaturedWorkContent | None:
    if not work_show:
        return None

    intros: list[tuple[int, dict[str, str]]] = []
    for idx, row in enumerate(_sheet_rows(ctx, "work_intro")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="work_intro",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if is_show(visibility):
            intros.append((int(row.get("sort_order", "0") or "0"), row))
    if not intros:
        ctx.issues.append(
            ContentPipelineIssue(
                severity=IssueSeverity.WARNING,
                worksheet="work_intro",
                row_number=None,
                field=None,
                code="missing_work_intro",
                message="No SHOW work_intro row; using empty intro",
            )
        )
        intro = FeaturedWorkIntro(title="", introduction="")
    else:
        intros.sort(key=lambda pair: pair[0])
        row = intros[0][1]
        intro = FeaturedWorkIntro(
            title=row.get("title", "").strip(),
            introduction=row.get("introduction", "").strip(),
        )

    achievements: list[FeaturedAchievementItem] = []
    for idx, row in enumerate(_sheet_rows(ctx, "achievements")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="achievements",
            row_number=row_number,
        )
        if issue or not is_show(visibility):
            if issue:
                ctx.issues.append(issue)
            continue
        sort_order, _ = parse_int(
            row.get("sort_order", ""),
            worksheet="achievements",
            row_number=row_number,
            field="sort_order",
            required=False,
        )
        achievements.append(
            FeaturedAchievementItem(
                id=row.get("id", "").strip(),
                competition_name=row.get("competition_name", "").strip(),
                rank=optional_str(row.get("rank", "")),
                description=optional_str(row.get("description", "")),
                sort_order=sort_order or 0,
            )
        )
    achievements.sort(key=lambda item: (item.sort_order, item.competition_name.lower()))

    positions: list[FeaturedPositionItem] = []
    for idx, row in enumerate(_sheet_rows(ctx, "positions_of_responsibility")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="positions_of_responsibility",
            row_number=row_number,
        )
        if issue or not is_show(visibility):
            if issue:
                ctx.issues.append(issue)
            continue
        is_present, _ = parse_bool(
            row.get("is_present", ""),
            worksheet="positions_of_responsibility",
            row_number=row_number,
            field="is_present",
        )
        sort_order, _ = parse_int(
            row.get("sort_order", ""),
            worksheet="positions_of_responsibility",
            row_number=row_number,
            field="sort_order",
            required=False,
        )
        start_date, sd_issue = parse_iso_date(
            row.get("start_date", ""),
            worksheet="positions_of_responsibility",
            row_number=row_number,
            field="start_date",
            required=True,
        )
        if sd_issue:
            ctx.issues.append(sd_issue)
            continue
        end_date, ed_issue = parse_iso_date(
            row.get("end_date", ""),
            worksheet="positions_of_responsibility",
            row_number=row_number,
            field="end_date",
            required=False,
        )
        if ed_issue:
            ctx.issues.append(ed_issue)
            continue
        positions.append(
            FeaturedPositionItem(
                id=row.get("id", "").strip(),
                role_title=row.get("role_title", "").strip(),
                organization=row.get("organization", "").strip(),
                start_date=start_date or "",
                end_date=end_date,
                is_present=bool(is_present),
                responsibilities=split_bullets(row.get("responsibilities", "")),
                outcomes=optional_str(row.get("outcomes", "")),
                sort_order=sort_order or 0,
            )
        )
    positions.sort(key=lambda item: (item.sort_order, item.role_title.lower()))

    certifications: list[FeaturedCertificationItem] = []
    for idx, row in enumerate(_sheet_rows(ctx, "certifications")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="certifications",
            row_number=row_number,
        )
        if issue or not is_show(visibility):
            if issue:
                ctx.issues.append(issue)
            continue
        sort_order, _ = parse_int(
            row.get("sort_order", ""),
            worksheet="certifications",
            row_number=row_number,
            field="sort_order",
            required=False,
        )
        issue_date, id_issue = parse_iso_date(
            row.get("issue_date", ""),
            worksheet="certifications",
            row_number=row_number,
            field="issue_date",
            required=False,
        )
        if id_issue:
            ctx.issues.append(id_issue)
            continue
        expiry_date, ed_issue = parse_iso_date(
            row.get("expiry_date", ""),
            worksheet="certifications",
            row_number=row_number,
            field="expiry_date",
            required=False,
        )
        if ed_issue:
            ctx.issues.append(ed_issue)
            continue
        certifications.append(
            FeaturedCertificationItem(
                id=row.get("id", "").strip(),
                name=row.get("name", "").strip(),
                issuer=row.get("issuer", "").strip(),
                issue_date=issue_date,
                expiry_date=expiry_date,
                verification_url=optional_str(row.get("verification_url", "")),
                sort_order=sort_order or 0,
            )
        )
    certifications.sort(key=lambda item: (item.sort_order, item.name.lower()))

    return FeaturedWorkContent(
        intro=intro,
        achievements=achievements,
        positions=positions,
        certifications=certifications,
    )


def _published_project_ids(projects: list[ProjectRecord]) -> set[str]:
    return {
        record.project_id
        for record in projects
        if is_publication_valid(record)
    }


def _build_journey(
    ctx: _Ctx,
    journey_show: bool,
    projects: list[ProjectRecord],
) -> JourneyContent | None:
    if not journey_show:
        return None

    intro_map: dict[str, JourneyIntroBlock] = {}
    for key in JOURNEY_INTRO_KEYS:
        intro_map[key] = JourneyIntroBlock(title="", introduction="")

    for idx, row in enumerate(_sheet_rows(ctx, "journey_section_intros")):
        row_number = _row_num(idx)
        intro_key = row.get("intro_key", "").strip()
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="journey_section_intros",
            row_number=row_number,
        )
        if issue:
            ctx.issues.append(issue)
            continue
        if intro_key not in JOURNEY_INTRO_KEYS:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.ROW_SKIP,
                    worksheet="journey_section_intros",
                    row_number=row_number,
                    field="intro_key",
                    code="invalid_intro_key",
                    message=f"Unknown intro_key {intro_key!r}",
                )
            )
            continue
        if is_show(visibility):
            intro_map[intro_key] = JourneyIntroBlock(
                title=row.get("title", "").strip(),
                introduction=row.get("introduction", "").strip(),
            )

    published_ids = _published_project_ids(projects)

    achievements_by_parent: dict[tuple[str, str], list[JourneyAchievementItem]] = {}
    for idx, row in enumerate(_sheet_rows(ctx, "experience_achievements")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="experience_achievements",
            row_number=row_number,
        )
        if issue or not is_show(visibility):
            if issue:
                ctx.issues.append(issue)
            continue
        parent_type = row.get("parent_type", "").strip()
        parent_id = row.get("parent_id", "").strip()
        item = JourneyAchievementItem(
            id=row.get("id", "").strip(),
            text=row.get("text", "").strip(),
            highlight=optional_str(row.get("highlight", "")),
        )
        achievements_by_parent.setdefault((parent_type, parent_id), []).append(item)

    contributions_by_experience: dict[str, list[tuple[int, dict[str, str]]]] = {}
    for idx, row in enumerate(_sheet_rows(ctx, "experience_project_contributions")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="experience_project_contributions",
            row_number=row_number,
        )
        if issue or not is_show(visibility):
            if issue:
                ctx.issues.append(issue)
            continue
        experience_id = row.get("experience_id", "").strip()
        project_id = row.get("project_id", "").strip()
        if project_id not in published_ids:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.ROW_SKIP,
                    worksheet="experience_project_contributions",
                    row_number=row_number,
                    field="project_id",
                    code="unpublished_project_reference",
                    message=f"project_id {project_id!r} is not a published project",
                )
            )
            continue
        sort_order = int(row.get("sort_order", "0") or "0")
        contributions_by_experience.setdefault(experience_id, []).append((sort_order, row))

    experiences: list[JourneyExperienceItem] = []
    for idx, row in enumerate(_sheet_rows(ctx, "experience")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="experience",
            row_number=row_number,
        )
        if issue or not is_show(visibility):
            if issue:
                ctx.issues.append(issue)
            continue
        exp_id = row.get("id", "").strip()
        is_present, _ = parse_bool(
            row.get("is_present", ""),
            worksheet="experience",
            row_number=row_number,
            field="is_present",
        )
        sort_order, _ = parse_int(
            row.get("sort_order", ""),
            worksheet="experience",
            row_number=row_number,
            field="sort_order",
            required=False,
        )
        start_date, sd_issue = parse_iso_date(
            row.get("start_date", ""),
            worksheet="experience",
            row_number=row_number,
            field="start_date",
            required=True,
        )
        if sd_issue:
            ctx.issues.append(sd_issue)
            continue
        end_date, ed_issue = parse_iso_date(
            row.get("end_date", ""),
            worksheet="experience",
            row_number=row_number,
            field="end_date",
            required=False,
        )
        if ed_issue:
            ctx.issues.append(ed_issue)
            continue
        exp_projects: list[JourneyExperienceProject] = []
        associated_ids: list[str] = []
        for _order, contrib in sorted(
            contributions_by_experience.get(exp_id, []),
            key=lambda pair: pair[0],
        ):
            pid = contrib.get("project_id", "").strip()
            associated_ids.append(pid)
            contrib_id = contrib.get("id", "").strip()
            exp_projects.append(
                JourneyExperienceProject(
                    project_id=pid,
                    responsibilities=split_bullets(contrib.get("responsibilities", "")),
                    achievements=achievements_by_parent.get(
                        ("experience_project", contrib_id),
                        [],
                    ),
                )
            )

        experiences.append(
            JourneyExperienceItem(
                id=exp_id,
                organization=row.get("organization", "").strip(),
                role=row.get("role", "").strip(),
                start_date=start_date or "",
                end_date=end_date,
                is_present=bool(is_present),
                company_introduction=optional_str(row.get("company_introduction", "")),
                projects=exp_projects,
                responsibilities=split_bullets(row.get("responsibilities", ""))
                if not exp_projects
                else [],
                achievements=achievements_by_parent.get(("experience", exp_id), [])
                if not exp_projects
                else [],
                associated_project_ids=associated_ids,
                sort_order=sort_order or 0,
            )
        )
    experiences.sort(key=lambda item: (item.sort_order, item.organization.lower()))

    education: list[JourneyEducationItem] = []
    for idx, row in enumerate(_sheet_rows(ctx, "education")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="education",
            row_number=row_number,
        )
        if issue or not is_show(visibility):
            if issue:
                ctx.issues.append(issue)
            continue
        is_present, _ = parse_bool(
            row.get("is_present", ""),
            worksheet="education",
            row_number=row_number,
            field="is_present",
        )
        sort_order, _ = parse_int(
            row.get("sort_order", ""),
            worksheet="education",
            row_number=row_number,
            field="sort_order",
            required=False,
        )
        start_date, sd_issue = parse_iso_date(
            row.get("start_date", ""),
            worksheet="education",
            row_number=row_number,
            field="start_date",
            required=True,
        )
        if sd_issue:
            ctx.issues.append(sd_issue)
            continue
        end_date, ed_issue = parse_iso_date(
            row.get("end_date", ""),
            worksheet="education",
            row_number=row_number,
            field="end_date",
            required=False,
        )
        if ed_issue:
            ctx.issues.append(ed_issue)
            continue
        education.append(
            JourneyEducationItem(
                id=row.get("id", "").strip(),
                institution=row.get("institution", "").strip(),
                degree=row.get("degree", "").strip(),
                start_date=start_date or "",
                end_date=end_date,
                is_present=bool(is_present),
                cgpa=optional_str(row.get("cgpa", "")),
                coursework=split_csv(row.get("coursework", "")),
                additional_details=optional_str(row.get("additional_details", "")),
                sort_order=sort_order or 0,
            )
        )
    education.sort(key=lambda item: (item.sort_order, item.institution.lower()))

    skill_categories: list[JourneySkillCategoryItem] = []
    for idx, row in enumerate(_optional_sheet_rows(ctx, "skill_categories")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="skill_categories",
            row_number=row_number,
        )
        if issue or not is_show(visibility):
            if issue:
                ctx.issues.append(issue)
            continue
        sort_order, _ = parse_int(
            row.get("sort_order", ""),
            worksheet="skill_categories",
            row_number=row_number,
            field="sort_order",
            required=False,
        )
        title = row.get("title", "").strip()
        if not title:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.WARNING,
                    worksheet="skill_categories",
                    row_number=row_number,
                    field="title",
                    code="missing_required_value",
                    message="Skill category title is empty",
                )
            )
            continue
        skill_categories.append(
            JourneySkillCategoryItem(
                id=row.get("id", "").strip(),
                title=title,
                sort_order=sort_order or 0,
            )
        )
    skill_categories.sort(key=lambda item: (item.sort_order, item.title.lower()))
    if not skill_categories:
        skill_categories = list(DEFAULT_SKILL_CATEGORIES)
    category_ids = {item.id for item in skill_categories if item.id}

    skills: list[JourneySkillItem] = []
    for idx, row in enumerate(_sheet_rows(ctx, "skills")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="skills",
            row_number=row_number,
        )
        if issue or not is_show(visibility):
            if issue:
                ctx.issues.append(issue)
            continue
        sort_order, _ = parse_int(
            row.get("sort_order", ""),
            worksheet="skills",
            row_number=row_number,
            field="sort_order",
            required=False,
        )
        skill_id = row.get("id", "").strip()
        name = row.get("name", "").strip()
        if not name:
            continue
        category_id = resolve_legacy_category_id(
            skill_id,
            row.get("category_id", "").strip(),
        )
        if not category_id or category_id not in category_ids:
            ctx.issues.append(
                ContentPipelineIssue(
                    severity=IssueSeverity.WARNING,
                    worksheet="skills",
                    row_number=row_number,
                    field="category_id",
                    code="unknown_skill_category",
                    message=f"Skill {skill_id!r} references missing or unknown category_id {category_id!r}",
                )
            )
            continue
        skills.append(
            JourneySkillItem(
                id=skill_id,
                name=name,
                category_id=category_id,
                sort_order=sort_order or 0,
            )
        )
    skills.sort(key=lambda item: (item.sort_order, item.name.lower()))

    return JourneyContent(
        professional_intro=intro_map["professional"],
        academic_intro=intro_map["academic"],
        technical_intro=intro_map["technical"],
        experience=experiences,
        education=education,
        skill_categories=skill_categories,
        skills=skills,
    )


def _build_beyond_section_config(
    ctx: _Ctx,
    beyond_show: bool,
) -> list[BeyondSectionConfigItem]:
    if not beyond_show:
        return []
    items: list[BeyondSectionConfigItem] = []
    for idx, row in enumerate(_sheet_rows(ctx, "beyond_section_config")):
        row_number = _row_num(idx)
        visibility, issue = parse_visibility(
            row.get("visibility_status", ""),
            worksheet="beyond_section_config",
            row_number=row_number,
        )
        if issue or not is_show(visibility):
            if issue:
                ctx.issues.append(issue)
            continue
        sort_order, _ = parse_int(
            row.get("sort_order", ""),
            worksheet="beyond_section_config",
            row_number=row_number,
            field="sort_order",
            required=False,
        )
        items.append(
            BeyondSectionConfigItem(
                config_key=row.get("config_key", "").strip(),
                image_url=row.get("image_url", "").strip(),
                image_alt=row.get("image_alt", "").strip(),
                sort_order=sort_order or 0,
            )
        )
    items.sort(key=lambda item: item.sort_order)
    return items


def _inspiration_issue(
    ctx: _Ctx,
    severity: IssueSeverity,
    row_number: int,
    field_name: str,
    code: str,
    message: str,
) -> None:
    ctx.issues.append(
        ContentPipelineIssue(
            severity=severity,
            worksheet="beyond_inspiration",
            row_number=row_number,
            field=field_name,
            code=code,
            message=message,
        )
    )


def _is_http_url(value: str) -> bool:
    if not value.lower().startswith(("http://", "https://")):
        return False
    if any(ch.isspace() or ord(ch) < 32 for ch in value):
        return False
    try:
        parts = urlsplit(value)
    except ValueError:
        return False
    return parts.scheme in ("http", "https") and bool(parts.hostname)


def _build_beyond_and_contact(
    ctx: _Ctx,
    sections: SectionVisibility,
    profile_components: ProfileComponents,
) -> BeyondResponse | None:
    philosophy: list[PhilosophyItem] = []
    interests: list[InterestItem] = []
    inspiration: list[InspirationItem] = []

    if sections.beyond:
        for idx, row in enumerate(_sheet_rows(ctx, "beyond_philosophy")):
            row_number = _row_num(idx)
            visibility, issue = parse_visibility(
                row.get("visibility_status", ""),
                worksheet="beyond_philosophy",
                row_number=row_number,
            )
            if issue or not is_show(visibility):
                if issue:
                    ctx.issues.append(issue)
                continue
            variant = row.get("variant", "").strip()
            if variant not in ("quote", "principle"):
                ctx.issues.append(
                    ContentPipelineIssue(
                        severity=IssueSeverity.ROW_SKIP,
                        worksheet="beyond_philosophy",
                        row_number=row_number,
                        field="variant",
                        code="invalid_variant",
                        message="variant must be quote or principle",
                    )
                )
                continue
            if variant != "quote":
                continue
            sort_order, _ = parse_int(
                row.get("sort_order", ""),
                worksheet="beyond_philosophy",
                row_number=row_number,
                field="sort_order",
                required=False,
            )
            philosophy.append(
                PhilosophyItem(
                    id=row.get("id", "").strip(),
                    variant="quote",
                    body=row.get("body", "").strip(),
                    emphasis=split_csv(row.get("emphasis", "")),
                    sort_order=sort_order or 0,
                )
            )
        philosophy.sort(key=lambda item: item.sort_order)

        for idx, row in enumerate(_sheet_rows(ctx, "beyond_interests")):
            row_number = _row_num(idx)
            visibility, issue = parse_visibility(
                row.get("visibility_status", ""),
                worksheet="beyond_interests",
                row_number=row_number,
            )
            if issue or not is_show(visibility):
                if issue:
                    ctx.issues.append(issue)
                continue
            layout = row.get("layout_variant", "").strip() or "default"
            if layout not in ("default", "wide", "tall", "feature"):
                ctx.issues.append(
                    ContentPipelineIssue(
                        severity=IssueSeverity.ROW_SKIP,
                        worksheet="beyond_interests",
                        row_number=row_number,
                        field="layout_variant",
                        code="invalid_layout_variant",
                        message="layout_variant is not allowed",
                    )
                )
                continue
            sort_order, _ = parse_int(
                row.get("sort_order", ""),
                worksheet="beyond_interests",
                row_number=row_number,
                field="sort_order",
                required=False,
            )
            interests.append(
                InterestItem(
                    interest_id=row.get("interest_id", "").strip(),
                    title=row.get("title", "").strip(),
                    description=row.get("description", "").strip(),
                    image_url=optional_str(row.get("image_url", "")),
                    image_alt=optional_str(row.get("image_alt", "")),
                    icon=row.get("icon", "").strip(),
                    layout_variant=layout,  # type: ignore[arg-type]
                    sort_order=sort_order or 0,
                )
            )
        interests.sort(key=lambda item: item.sort_order)

        for idx, row in enumerate(_sheet_rows(ctx, "beyond_inspiration")):
            row_number = _row_num(idx)
            visibility, issue = parse_visibility(
                row.get("visibility_status", ""),
                worksheet="beyond_inspiration",
                row_number=row_number,
            )
            if issue or not is_show(visibility):
                if issue:
                    ctx.issues.append(issue)
                continue
            title = row.get("title", "").strip()
            if not title:
                _inspiration_issue(
                    ctx,
                    IssueSeverity.ROW_SKIP,
                    row_number,
                    "title",
                    "missing_title",
                    "reading item title is empty",
                )
                continue
            item_id = row.get("id", "").strip()
            if item_id and not _track_id(ctx, "beyond_inspiration", "id", item_id, row_number):
                continue
            sort_order, so_issue = parse_int(
                row.get("sort_order", ""),
                worksheet="beyond_inspiration",
                row_number=row_number,
                field="sort_order",
                required=False,
            )
            if so_issue:
                _inspiration_issue(
                    ctx,
                    IssueSeverity.WARNING,
                    row_number,
                    "sort_order",
                    so_issue.code,
                    so_issue.message,
                )
            url = optional_str(row.get("url", ""))
            if url and not _is_http_url(url):
                _inspiration_issue(
                    ctx,
                    IssueSeverity.WARNING,
                    row_number,
                    "url",
                    "invalid_url",
                    "reading item url must be an absolute http(s) URL; ignored",
                )
                url = None
            inspiration.append(
                InspirationItem(
                    id=item_id,
                    title=title,
                    category=row.get("category", "").strip(),
                    attribution=optional_str(row.get("attribution", "")),
                    cover_image_url=optional_str(row.get("cover_image_url", "")),
                    cover_image_alt=optional_str(row.get("cover_image_alt", "")),
                    display_cover_url=optional_str(row.get("display_cover_url", "")),
                    description=optional_str(row.get("description", "")),
                    reflection=optional_str(row.get("reflection", "")),
                    url=url,
                    sort_order=sort_order or 0,
                )
            )
        inspiration.sort(key=lambda item: item.sort_order)

    methods: list[ContactMethodItem] = []
    personal_resources: list[PersonalResourceItem] = []
    social_contact: list[SocialLinkItem] = []
    email: str | None = None
    terminal = TerminalClosing(sign_off="", command_line="")

    social_component_show = is_show(ctx.component_visibility.get("social_links"))

    if sections.contact:
        for idx, row in enumerate(_sheet_rows(ctx, "contact_methods")):
            row_number = _row_num(idx)
            visibility, issue = parse_visibility(
                row.get("visibility_status", ""),
                worksheet="contact_methods",
                row_number=row_number,
            )
            if issue or not is_show(visibility):
                if issue:
                    ctx.issues.append(issue)
                continue
            kind = row.get("kind", "").strip()
            value = row.get("value", "").strip()
            sort_order, _ = parse_int(
                row.get("sort_order", ""),
                worksheet="contact_methods",
                row_number=row_number,
                field="sort_order",
                required=False,
            )
            methods.append(
                ContactMethodItem(
                    id=row.get("id", "").strip(),
                    kind=kind,
                    label=row.get("label", "").strip(),
                    value=value,
                    sort_order=sort_order or 0,
                )
            )
            if kind == "email" and email is None and value:
                email = value
        methods.sort(key=lambda item: item.sort_order)

        for idx, row in enumerate(_sheet_rows(ctx, "personal_resources")):
            row_number = _row_num(idx)
            visibility, issue = parse_visibility(
                row.get("visibility_status", ""),
                worksheet="personal_resources",
                row_number=row_number,
            )
            if issue or not is_show(visibility):
                if issue:
                    ctx.issues.append(issue)
                continue
            url = optional_str(row.get("url", ""))
            if not url:
                continue
            sort_order, _ = parse_int(
                row.get("sort_order", ""),
                worksheet="personal_resources",
                row_number=row_number,
                field="sort_order",
                required=False,
            )
            personal_resources.append(
                PersonalResourceItem(
                    id=row.get("id", "").strip(),
                    title=row.get("title", "").strip(),
                    description=optional_str(row.get("description", "")),
                    url=url,
                    category=optional_str(row.get("category", "")),
                    document_type=optional_str(row.get("document_type", "")),
                    sort_order=sort_order or 0,
                )
            )
        personal_resources.sort(key=lambda item: item.sort_order)

        contact_profile_links = _parse_social_for_surface(
            ctx,
            "contact",
            component_show=social_component_show,
            section_show=True,
        )
        social_contact = [
            SocialLinkItem(
                id=item.id,
                platform=item.platform,
                label=item.label,
                url=item.url,
                icon=item.icon,
                sort_order=item.sort_order,
            )
            for item in contact_profile_links
        ]

    if sections.beyond:
        terminal_rows: list[tuple[int, dict[str, str]]] = []
        for idx, row in enumerate(_sheet_rows(ctx, "beyond_terminal")):
            row_number = _row_num(idx)
            visibility, issue = parse_visibility(
                row.get("visibility_status", ""),
                worksheet="beyond_terminal",
                row_number=row_number,
            )
            if issue:
                ctx.issues.append(issue)
                continue
            if is_show(visibility):
                terminal_rows.append((int(row.get("sort_order", "0") or "0"), row))
        if terminal_rows:
            terminal_rows.sort(key=lambda pair: pair[0])
            row = terminal_rows[0][1]
            terminal = TerminalClosing(
                sign_off=row.get("sign_off", "").strip(),
                command_line=row.get("command_line", "").strip(),
            )

    if not sections.beyond and not sections.contact:
        return None

    return BeyondResponse(
        philosophy=philosophy,
        interests=interests,
        inspiration=inspiration,
        contact=BeyondContactInfo(email=email, methods=methods),
        social_links=social_contact,
        personal_resources=personal_resources,
        terminal_closing=terminal,
    )