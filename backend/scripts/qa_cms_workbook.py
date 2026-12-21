"""Controlled CMS workbook for local visual QA (no Google Sheets)."""

from __future__ import annotations

import copy

from integrations.google_sheets_cms import CmsWorksheetData
from services.cms_workbook_spec import CMS_REQUIRED_HEADERS
from tests.test_content_pipeline import _minimal_valid_workbook, ws


def build_qa_visual_workbook() -> dict[str, CmsWorksheetData]:
    """Pipeline-valid workbook with local `public/images` URLs for visual checks."""
    data = copy.deepcopy(_minimal_valid_workbook())
    data["site_config"] = ws(
        CMS_REQUIRED_HEADERS["site_config"],
        ("header_brand_name", "QA Portfolio", "SHOW"),
    )
    data["hero_content"] = ws(
        CMS_REQUIRED_HEADERS["hero_content"],
        (
            "hero-qa",
            "SHOW",
            "Controlled test introduction for Phase 8.3.10 visual QA.",
            "Engineer · CMS QA dataset",
            "Explore work",
            "Get in touch",
            "/images/IMG_20260228_140641.jpg",
            "QA hero environmental portrait",
            "50% 28%",
            "1",
        ),
    )
    data["profile_media"] = ws(
        CMS_REQUIRED_HEADERS["profile_media"],
        (
            "portrait",
            "SHOW",
            "/images/IMG20260228105901.jpg",
            "QA profile portrait",
            "50% 12%",
            "1",
        ),
    )
    data["beyond_section_config"] = ws(
        CMS_REQUIRED_HEADERS["beyond_section_config"],
        (
            "experience_background_image",
            "SHOW",
            "/images/PXL_20260228_084017159.PORTRAIT.jpg",
            "Beyond section backdrop (QA)",
            "1",
        ),
    )
    data["contact_copy"] = ws(
        CMS_REQUIRED_HEADERS["contact_copy"],
        (
            "section_intro",
            "SHOW",
            "QA contact intro — collaborate or connect using the CMS-managed methods below.",
            "1",
        ),
    )
    data["achievements"] = ws(
        CMS_REQUIRED_HEADERS["achievements"],
        ("ach-qa", "SHOW", "QA Hackathon", "1st", "Achievement row for Featured Work.", "1"),
    )
    return data


def build_qa_workbook_journey_hidden() -> dict[str, CmsWorksheetData]:
    """Same as visual QA but Journey section hidden — navigation/visibility checks."""
    data = build_qa_visual_workbook()
    data["sections"] = ws(
        CMS_REQUIRED_HEADERS["sections"],
        ("hero", "SHOW", "1", "Hero", "hero"),
        ("profile", "SHOW", "2", "Profile", "profile"),
        ("journey", "HIDE", "3", "Journey", "journey"),
        ("work", "SHOW", "4", "Work", "work"),
        ("beyond", "SHOW", "5", "Beyond", "beyond"),
        ("contact", "SHOW", "6", "Contact", "contact"),
    )
    return data