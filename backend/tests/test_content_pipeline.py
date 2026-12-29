"""CMS content pipeline (Phase 8.3.4)."""

from __future__ import annotations

import copy

from integrations.google_sheets_cms import CMS_WORKSHEET_NAMES, CmsWorksheetData
from services.cms_workbook_spec import CMS_REQUIRED_HEADERS
from services.content_pipeline import run_content_pipeline
from services.projects_service import is_publication_valid


def ws(headers: tuple[str, ...], *rows: tuple[str, ...]) -> CmsWorksheetData:
    return CmsWorksheetData(headers=list(headers), rows=[list(row) for row in rows])


def empty_workbook() -> dict[str, CmsWorksheetData]:
    data: dict[str, CmsWorksheetData] = {}
    for name in CMS_WORKSHEET_NAMES:
        data[name] = ws(CMS_REQUIRED_HEADERS[name])
    return data


def _minimal_valid_workbook() -> dict[str, CmsWorksheetData]:
    data = empty_workbook()
    data["sections"] = ws(
        CMS_REQUIRED_HEADERS["sections"],
        ("hero", "SHOW", "1", "Hero", "hero"),
        ("profile", "SHOW", "2", "Profile", "profile"),
        ("journey", "SHOW", "3", "Journey", "journey"),
        ("work", "SHOW", "4", "Work", "work"),
        ("beyond", "SHOW", "5", "Beyond", "beyond"),
        ("contact", "SHOW", "6", "Contact", "contact"),
    )
    data["site_config"] = ws(
        CMS_REQUIRED_HEADERS["site_config"],
        ("header_brand_name", "Test Brand", "SHOW"),
    )
    data["site_routes"] = ws(
        CMS_REQUIRED_HEADERS["site_routes"],
        ("projects", "SHOW", "1", "Projects", "/projects"),
    )
    data["hero_content"] = ws(
        CMS_REQUIRED_HEADERS["hero_content"],
        (
            "hero-1",
            "SHOW",
            "Hello",
            "",
            "Explore",
            "Contact",
            "/images/hero.jpg",
            "Hero alt",
            "50% 50%",
            "1",
        ),
    )
    data["profile_fields"] = ws(
        CMS_REQUIRED_HEADERS["profile_fields"],
        ("name", "Ada Lovelace", "SHOW", "1"),
        ("tagline", "Engineer", "SHOW", "2"),
        ("location", "London", "SHOW", "3"),
        ("specialisations", "Math, Computing", "SHOW", "4"),
        ("headline", "Headline", "SHOW", "5"),
        ("introduction", "Intro", "SHOW", "6"),
        ("profile_content", "Unified profile story", "SHOW", "7"),
    )
    data["profile_media"] = ws(
        CMS_REQUIRED_HEADERS["profile_media"],
        ("portrait", "SHOW", "/img.png", "Portrait alt", "50% 10%", "1"),
    )
    data["profile_components"] = ws(
        CMS_REQUIRED_HEADERS["profile_components"],
        ("social_links", "profile", "SocialLinks", "SHOW", "1", "{}"),
        ("availability", "profile", "AvailabilityIndicator", "SHOW", "2", '{"status":"Open"}'),
    )
    data["social_links"] = ws(
        CMS_REQUIRED_HEADERS["social_links"],
        (
            "sl-1",
            "github",
            "GitHub",
            "https://github.com/example",
            "",
            "profile,contact",
            "SHOW",
            "1",
        ),
    )
    data["personal_resources"] = ws(
        CMS_REQUIRED_HEADERS["personal_resources"],
        (
            "res-1",
            "Resume",
            "CV",
            "/files/resume.pdf",
            "General",
            "resume",
            "FALSE",
            "SHOW",
            "1",
        ),
    )
    data["work_intro"] = ws(
        CMS_REQUIRED_HEADERS["work_intro"],
        ("wi-1", "SHOW", "Featured Work", "Intro body", "1"),
    )
    data["projects"] = ws(
        CMS_REQUIRED_HEADERS["projects"],
        (
            "proj-1",
            "SHOW",
            "Alpha",
            "Short desc",
            "Web",
            "Python",
            "10",
            "TRUE",
            "1",
            "Summary text",
            "2025",
            "https://cdn.example/thumb.png",
            "https://github.com/a",
            "https://demo.example",
            "Obj inline",
            "Feat inline",
            "Out inline",
            "Problem text",
        ),
        (
            "proj-hidden",
            "HIDE",
            "Hidden",
            "Short",
            "Web",
            "Go",
            "20",
            "FALSE",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
        ),
    )
    data["journey_section_intros"] = ws(
        CMS_REQUIRED_HEADERS["journey_section_intros"],
        ("professional", "SHOW", "Pro", "Pro intro", "1"),
        ("academic", "SHOW", "Academic", "Academic intro", "2"),
        ("technical", "SHOW", "Technical", "Technical intro", "3"),
    )
    data["beyond_section_config"] = ws(
        CMS_REQUIRED_HEADERS["beyond_section_config"],
        (
            "experience_background_image",
            "SHOW",
            "/images/beyond-backdrop.jpg",
            "Beyond section backdrop",
            "1",
        ),
    )
    data["beyond_philosophy"] = ws(
        CMS_REQUIRED_HEADERS["beyond_philosophy"],
        ("bp-1", "SHOW", "quote", "", "Plain text body", "", "/img/phil.jpg", "Philosophy alt", "", "1"),
    )
    data["beyond_interests"] = ws(
        CMS_REQUIRED_HEADERS["beyond_interests"],
        ("int-1", "SHOW", "Photography", "Photos", "/img/int.jpg", "Camera alt", "camera", "wide", "1"),
    )
    data["beyond_inspiration"] = ws(
        CMS_REQUIRED_HEADERS["beyond_inspiration"],
        ("insp-1", "SHOW", "The Alignment Problem", "book", "Brian Christian", "/img/book.jpg", "Book cover alt", "", "Desc", "Refl", "", "1"),
    )
    data["beyond_terminal"] = ws(
        CMS_REQUIRED_HEADERS["beyond_terminal"],
        ("bt-1", "SHOW", "Thanks", "> exit", "1"),
    )
    data["contact_copy"] = ws(
        CMS_REQUIRED_HEADERS["contact_copy"],
        ("section_intro", "SHOW", "Contact intro plain text", "1"),
    )
    data["contact_methods"] = ws(
        CMS_REQUIRED_HEADERS["contact_methods"],
        ("cm-1", "SHOW", "email", "Email", "ada@example.com", "1"),
    )
    return data


def test_valid_complete_dataset() -> None:
    raw = _minimal_valid_workbook()
    before = copy.deepcopy(raw)
    result = run_content_pipeline(raw)

    assert raw == before
    assert result.ok is True
    assert result.snapshot is not None
    snap = result.snapshot
    assert snap.navigation.brand_name == "Test Brand"
    assert snap.hero is not None
    assert snap.hero.name == "Ada Lovelace"
    assert snap.hero.tagline == "Engineer"
    assert snap.profile_overview is not None
    assert snap.profile_overview.identity.location == "London"
    assert snap.profile_overview.introduction.profile_content == "Unified profile story"
    assert not hasattr(snap.profile_overview.introduction, "professional_summary")
    assert not hasattr(snap.profile_overview.introduction, "about_me")
    assert not hasattr(snap.profile_overview.activity, "ongoing_projects")
    assert snap.profile_components.social_links is not None
    assert len(snap.profile_components.social_links.items) == 1
    assert snap.featured_work is not None
    assert snap.section_visibility.work is True
    proj = next(p for p in snap.projects if p.project_id == "proj-1")
    assert proj.thumbnail_url == "https://cdn.example/thumb.png"
    assert proj.problem_statement == "Problem text"
    assert is_publication_valid(proj)
    assert snap.journey is not None
    assert snap.beyond is not None
    assert snap.beyond.philosophy[0].body == "Plain text body"
    assert snap.beyond.philosophy[0].variant == "quote"
    assert not hasattr(snap.beyond.philosophy[0], "image_alt")
    assert not hasattr(snap.beyond.philosophy[0], "image_url")
    assert not hasattr(snap.beyond.philosophy[0], "icon")
    assert not hasattr(snap.beyond.philosophy[0], "title")
    assert snap.beyond.interests[0].image_alt == "Camera alt"
    assert snap.beyond.inspiration[0].cover_image_alt == "Book cover alt"
    assert len(snap.beyond_section_config) == 1
    assert snap.beyond_section_config[0].config_key == "experience_background_image"
    assert snap.beyond_section_config[0].image_url == "/images/beyond-backdrop.jpg"
    assert not hasattr(snap, "contact_section_intro")
    assert snap.beyond.contact.methods[0].value == "ada@example.com"


def test_empty_optional_worksheets() -> None:
    raw = _minimal_valid_workbook()
    result = run_content_pipeline(raw)
    assert result.ok is True
    assert result.snapshot is not None
    assert result.snapshot.projects  # required tab had data; others may be empty


def test_missing_worksheet_fails() -> None:
    raw = _minimal_valid_workbook()
    del raw["skills"]
    result = run_content_pipeline(raw)
    assert result.ok is False
    assert result.snapshot is None
    assert any(i.code == "missing_worksheet" for i in result.fatal_issues)


def test_missing_required_header_fails() -> None:
    raw = _minimal_valid_workbook()
    raw["skills"] = ws(("id", "visibility_status", "name"))  # missing sort_order
    result = run_content_pipeline(raw)
    assert result.ok is False
    assert any(i.code == "missing_required_header" for i in result.fatal_issues)


def test_invalid_visibility_row_skipped() -> None:
    raw = _minimal_valid_workbook()
    raw["achievements"] = ws(
        CMS_REQUIRED_HEADERS["achievements"],
        ("a1", "MAYBE", "Comp", "", "", "1"),
    )
    result = run_content_pipeline(raw)
    assert result.ok is True
    assert any(i.code == "invalid_visibility_status" for i in result.issues)


def test_duplicate_project_id_skipped() -> None:
    raw = _minimal_valid_workbook()
    row = list(raw["projects"].rows[0])
    raw["projects"] = ws(CMS_REQUIRED_HEADERS["projects"], tuple(row), tuple(row))
    result = run_content_pipeline(raw)
    assert any(i.code == "duplicate_id" for i in result.issues)
    assert len([p for p in result.snapshot.projects if p.project_id == "proj-1"]) == 1


def test_show_project_missing_category_reported() -> None:
    raw = _minimal_valid_workbook()
    raw["projects"] = ws(
        CMS_REQUIRED_HEADERS["projects"],
        (
            "bad-pub",
            "SHOW",
            "Title",
            "Short",
            "",
            "Python",
            "1",
            "FALSE",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
        ),
    )
    result = run_content_pipeline(raw)
    assert any(i.code == "invalid_publication" for i in result.issues)
    assert not is_publication_valid(result.snapshot.projects[0])


def test_work_section_hide_excludes_featured_work() -> None:
    raw = _minimal_valid_workbook()
    raw["sections"] = ws(
        CMS_REQUIRED_HEADERS["sections"],
        ("hero", "SHOW", "1", "Hero", "hero"),
        ("profile", "SHOW", "2", "Profile", "profile"),
        ("journey", "SHOW", "3", "Journey", "journey"),
        ("work", "HIDE", "4", "Work", "work"),
        ("beyond", "SHOW", "5", "Beyond", "beyond"),
        ("contact", "SHOW", "6", "Contact", "contact"),
    )
    result = run_content_pipeline(raw)
    assert result.snapshot is not None
    assert result.snapshot.featured_work is None
    assert result.snapshot.section_visibility.work is False
    # Archive projects are not gated by work section
    assert any(p.project_id == "proj-1" for p in result.snapshot.projects)


def test_profile_section_hide_clears_profile_slices() -> None:
    raw = _minimal_valid_workbook()
    raw["sections"] = ws(
        CMS_REQUIRED_HEADERS["sections"],
        ("hero", "SHOW", "1", "Hero", "hero"),
        ("profile", "DRAFT", "2", "Profile", "profile"),
        ("journey", "SHOW", "3", "Journey", "journey"),
        ("work", "SHOW", "4", "Work", "work"),
        ("beyond", "SHOW", "5", "Beyond", "beyond"),
        ("contact", "SHOW", "6", "Contact", "contact"),
    )
    result = run_content_pipeline(raw)
    snap = result.snapshot
    assert snap is not None
    assert snap.profile_overview is None
    assert snap.profile_components.resume is None
    assert snap.profile_components.social_links is None


def test_unpublished_project_reference_in_journey() -> None:
    raw = _minimal_valid_workbook()
    raw["experience"] = ws(
        CMS_REQUIRED_HEADERS["experience"],
        (
            "exp-1",
            "SHOW",
            "Org",
            "Role",
            "2020-01-01",
            "",
            "TRUE",
            "",
            "",
            "1",
        ),
    )
    raw["experience_project_contributions"] = ws(
        CMS_REQUIRED_HEADERS["experience_project_contributions"],
        ("epc-1", "exp-1", "proj-hidden", "Did things", "SHOW", "1"),
    )
    result = run_content_pipeline(raw)
    assert any(i.code == "unpublished_project_reference" for i in result.issues)


def test_resume_show_without_primary_is_fatal() -> None:
    raw = _minimal_valid_workbook()
    raw["profile_components"] = ws(
        CMS_REQUIRED_HEADERS["profile_components"],
        ("resume", "profile", "ResumeButton", "SHOW", "1", '{"label":"Resume"}'),
    )
    result = run_content_pipeline(raw)
    assert result.ok is False
    assert any(i.code == "missing_primary_resume" for i in result.fatal_issues)


def test_site_routes_independent_of_work_section() -> None:
    raw = _minimal_valid_workbook()
    raw["sections"] = ws(
        CMS_REQUIRED_HEADERS["sections"],
        ("hero", "SHOW", "1", "Hero", "hero"),
        ("profile", "SHOW", "2", "Profile", "profile"),
        ("journey", "SHOW", "3", "Journey", "journey"),
        ("work", "HIDE", "4", "Work", "work"),
        ("beyond", "SHOW", "5", "Beyond", "beyond"),
        ("contact", "SHOW", "6", "Contact", "contact"),
    )
    result = run_content_pipeline(raw)
    assert result.snapshot.navigation.routes[0].path == "/projects"


def test_featured_without_sort_order_emits_warning() -> None:
    raw = _minimal_valid_workbook()
    raw["projects"] = ws(
        CMS_REQUIRED_HEADERS["projects"],
        (
            "proj-1",
            "SHOW",
            "Alpha",
            "Short desc",
            "Web",
            "Python",
            "10",
            "TRUE",
            "",
            "",
            "2025",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
        ),
    )
    result = run_content_pipeline(raw)
    assert result.ok is True
    warning = next(i for i in result.issues if i.code == "missing_featured_sort_order")
    assert warning.field == "featured_sort_order"
    proj = result.snapshot.projects[0]
    assert proj.featured is True
    assert proj.featured_sort_order is None


def test_unknown_component_type_emits_warning_and_skips() -> None:
    raw = _minimal_valid_workbook()
    raw["profile_components"] = ws(
        CMS_REQUIRED_HEADERS["profile_components"],
        ("social_links", "profile", "UnknownWidget", "SHOW", "1", "{}"),
        ("availability", "profile", "AvailabilityIndicator", "SHOW", "2", '{"status":"Open"}'),
    )
    result = run_content_pipeline(raw)
    assert any(i.code == "unknown_component_type" for i in result.issues)
    assert result.snapshot.profile_components.social_links is None
    assert result.snapshot.profile_components.availability is not None


def test_unknown_component_id_emits_warning_and_skips() -> None:
    raw = _minimal_valid_workbook()
    raw["profile_components"] = ws(
        CMS_REQUIRED_HEADERS["profile_components"],
        ("mystery_block", "profile", "SocialLinks", "SHOW", "1", "{}"),
    )
    result = run_content_pipeline(raw)
    issue = next(i for i in result.issues if i.code == "unknown_component_id")
    assert issue.field == "component_id"
    assert issue.message.endswith("'mystery_block'")
    assert result.snapshot.profile_components.social_links is None


def test_journey_experience_accepts_leap_year_and_rejects_invalid_date() -> None:
    raw = _minimal_valid_workbook()
    raw["experience"] = ws(
        CMS_REQUIRED_HEADERS["experience"],
        (
            "exp-good",
            "SHOW",
            "Org",
            "Role",
            "2024-02-29",
            "",
            "TRUE",
            "",
            "",
            "1",
        ),
        (
            "exp-bad",
            "SHOW",
            "Org2",
            "Role2",
            "2023-02-29",
            "",
            "FALSE",
            "",
            "",
            "2",
        ),
    )
    result = run_content_pipeline(raw)
    assert result.snapshot.journey is not None
    assert len(result.snapshot.journey.experience) == 1
    assert result.snapshot.journey.experience[0].start_date == "2024-02-29"
    assert any(i.code == "invalid_calendar_date" for i in result.issues)


def test_education_optional_end_date_may_be_empty() -> None:
    raw = _minimal_valid_workbook()
    raw["education"] = ws(
        CMS_REQUIRED_HEADERS["education"],
        (
            "edu-1",
            "SHOW",
            "University",
            "BSc",
            "2020-09-01",
            "",
            "TRUE",
            "",
            "",
            "",
            "1",
        ),
    )
    result = run_content_pipeline(raw)
    assert len(result.snapshot.journey.education) == 1
    assert result.snapshot.journey.education[0].end_date is None


def test_obsolete_profile_fields_and_ongoing_projects_are_ignored() -> None:
    raw = _minimal_valid_workbook()
    raw["profile_fields"] = ws(
        CMS_REQUIRED_HEADERS["profile_fields"],
        ("name", "Ada Lovelace", "SHOW", "1"),
        ("headline", "Headline", "SHOW", "5"),
        ("introduction", "Intro", "SHOW", "6"),
        ("profile_content", "Unified profile story", "SHOW", "7"),
        ("professional_summary", "Old summary", "SHOW", "8"),
        ("about_me", "Old about", "SHOW", "9"),
    )
    raw["profile_activity"] = ws(
        CMS_REQUIRED_HEADERS["profile_activity"],
        ("act-1", "currently_working_on", "CMS rebuild", "In progress", "SHOW", "1"),
        ("act-2", "ongoing_projects", "Legacy ongoing", "Should be ignored", "SHOW", "2"),
        ("act-3", "upcoming_projects", "Next launch", "Queued", "SHOW", "3"),
    )
    result = run_content_pipeline(raw)
    assert result.ok is True
    assert result.snapshot is not None
    overview = result.snapshot.profile_overview
    assert overview is not None
    dumped = overview.model_dump()
    assert dumped["introduction"]["profile_content"] == "Unified profile story"
    assert "professional_summary" not in dumped["introduction"]
    assert "about_me" not in dumped["introduction"]
    assert "ongoing_projects" not in dumped["activity"]
    assert [item["title"] for item in dumped["activity"]["currently_working_on"]] == ["CMS rebuild"]
    assert [item["title"] for item in dumped["activity"]["upcoming_projects"]] == ["Next launch"]