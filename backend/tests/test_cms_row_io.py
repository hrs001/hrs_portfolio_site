"""CMS row parsing helpers (Phase 8.3.4.1)."""

import pytest

from services.cms_row_io import IssueSeverity, parse_iso_date, split_bullets


def test_split_bullets_preserves_commas_in_multi_sentence_prose() -> None:
    prose = (
        "Built inventory analytics across 1M+ sales records, combining discount optimization "
        "with XGBoost, ARIMA/SARIMA and Holt-Winters forecasting."
    )
    assert split_bullets(prose) == [prose]


def test_split_bullets_splits_semicolon_clauses_and_capitalizes() -> None:
    text = (
        "Led a 125-member core team; managed corporate and brand partnerships; "
        "coordinated sponsorship deliverables across 20+ events."
    )
    assert split_bullets(text) == [
        "Led a 125-member core team",
        "Managed corporate and brand partnerships",
        "Coordinated sponsorship deliverables across 20+ events.",
    ]


@pytest.mark.parametrize(
    ("value", "required", "expected"),
    [
        ("2024-02-29", True, "2024-02-29"),
        ("2023-02-28", True, "2023-02-28"),
        ("", False, None),
    ],
)
def test_parse_iso_date_valid(value: str, required: bool, expected: str | None) -> None:
    parsed, issue = parse_iso_date(
        value,
        worksheet="experience",
        row_number=2,
        field="start_date",
        required=required,
    )
    assert issue is None
    assert parsed == expected


def test_parse_iso_date_missing_required() -> None:
    parsed, issue = parse_iso_date(
        "",
        worksheet="education",
        row_number=3,
        field="start_date",
        required=True,
    )
    assert parsed is None
    assert issue is not None
    assert issue.severity == IssueSeverity.ROW_SKIP
    assert issue.code == "missing_date"


def test_parse_iso_date_invalid_format() -> None:
    parsed, issue = parse_iso_date(
        "21/02/2024",
        worksheet="certifications",
        row_number=4,
        field="issue_date",
        required=False,
    )
    assert parsed is None
    assert issue is not None
    assert issue.code == "invalid_date_format"


def test_parse_iso_date_impossible_calendar_date() -> None:
    parsed, issue = parse_iso_date(
        "2023-02-29",
        worksheet="positions_of_responsibility",
        row_number=5,
        field="start_date",
        required=True,
    )
    assert parsed is None
    assert issue is not None
    assert issue.code == "invalid_calendar_date"