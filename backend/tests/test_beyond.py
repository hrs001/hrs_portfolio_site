import pytest
from fastapi.testclient import TestClient

from main import app
from services.cms_workbook_spec import CMS_REQUIRED_HEADERS
from services.content_pipeline import run_content_pipeline
from services.snapshot_publisher import build_public_portfolio_content
from tests.cms_api_support import publish_minimal_cms_cache, publish_snapshot
from tests.test_content_pipeline import _minimal_valid_workbook, ws

client = TestClient(app)


def test_get_beyond_returns_structured_payload() -> None:
    publish_minimal_cms_cache()
    response = client.get("/api/v1/beyond")
    assert response.status_code == 200
    data = response.json()
    assert "philosophy" in data
    assert "interests" in data
    assert "inspiration" in data
    assert "terminal_closing" in data
    assert data["experience_background"] == {
        "image_url": "/images/beyond-backdrop.jpg",
        "image_alt": "Beyond section backdrop",
    }
    assert "contact_section_intro" not in data
    assert data["contact"]["methods"]
    assert data["social_links"]
    assert data["personal_resources"]
    assert data["philosophy"]
    assert all(item["variant"] == "quote" for item in data["philosophy"])
    for item in data["philosophy"]:
        assert "title" not in item
        assert "image_url" not in item
        assert "image_alt" not in item
        assert "icon" not in item

def _reading_row(
    item_id: str,
    title: str,
    *,
    visibility: str = "SHOW",
    author: str = "Some Author",
    url: str = "https://example.com/book",
    sort_order: str = "1",
) -> tuple[str, ...]:
    return (item_id, visibility, title, "", author, "", "", "", "", "", url, sort_order)


def _workbook(*rows: tuple[str, ...]):
    data = _minimal_valid_workbook()
    data["beyond_inspiration"] = ws(CMS_REQUIRED_HEADERS["beyond_inspiration"], *rows)
    return data


def test_principle_rows_are_omitted_from_beyond_payload() -> None:
    raw = _minimal_valid_workbook()
    raw["beyond_philosophy"] = ws(
        CMS_REQUIRED_HEADERS["beyond_philosophy"],
        ("bp-1", "SHOW", "quote", "", "Plain text body", "", "/img/phil.jpg", "Philosophy alt", "", "1"),
        ("bp-2", "SHOW", "principle", "Build to Understand", "First principle", "", "/img/p1.jpg", "P1", "code", "2"),
        ("bp-3", "SHOW", "principle", "Think Beyond the Obvious", "Second principle", "", "/img/p2.jpg", "P2", "compass", "3"),
    )
    result = run_content_pipeline(raw)
    assert result.ok and result.snapshot is not None and result.snapshot.beyond is not None
    assert [item.id for item in result.snapshot.beyond.philosophy] == ["bp-1"]
    publish_snapshot(result.snapshot)

    payload = client.get("/api/v1/beyond").json()["philosophy"]
    assert [item["id"] for item in payload] == ["bp-1"]
    assert payload[0]["variant"] == "quote"
    assert "title" not in payload[0]
    public = build_public_portfolio_content(result.snapshot).beyond
    assert public is not None
    assert [item.id for item in public.philosophy] == ["bp-1"]


def test_reading_items_respect_visibility_and_sort_order() -> None:
    result = run_content_pipeline(
        _workbook(
            _reading_row("b", "Second", author="Author B", url="https://example.com/b", sort_order="10"),
            _reading_row("a", "First", author="Author A", url="https://example.com/a", sort_order="2"),
            _reading_row("c", "Hidden", visibility="HIDE"),
            _reading_row("d", "Draft", visibility="DRAFT"),
        )
    )
    assert result.ok and result.snapshot is not None
    publish_snapshot(result.snapshot)

    expected = [
        ("a", "First", "Author A", "https://example.com/a", 2),
        ("b", "Second", "Author B", "https://example.com/b", 10),
    ]
    items = client.get("/api/v1/beyond").json()["inspiration"]
    assert [(i["id"], i["title"], i["attribution"], i["url"], i["sort_order"]) for i in items] == expected

    public = build_public_portfolio_content(result.snapshot).beyond
    assert public is not None
    assert [(i.id, i.title, i.attribution, i.url, i.sort_order) for i in public.inspiration] == expected


def test_reading_items_skip_missing_titles_and_duplicate_ids() -> None:
    result = run_content_pipeline(
        _workbook(
            _reading_row("a", "  "),
            _reading_row("a", "Kept"),
            _reading_row("a", "Duplicate"),
        )
    )
    assert result.ok and result.snapshot is not None and result.snapshot.beyond is not None
    assert [i.title for i in result.snapshot.beyond.inspiration] == ["Kept"]
    codes = {i.code for i in result.issues if i.worksheet == "beyond_inspiration"}
    assert codes == {"missing_title", "duplicate_id"}


@pytest.mark.parametrize(
    "bad_url",
    ["javascript:alert(1)", "data:text/html,hi", "ftp://example.com", "example.com/book", "https://", "https://[bad"],
)
def test_reading_items_drop_unsafe_urls(bad_url: str) -> None:
    result = run_content_pipeline(_workbook(_reading_row("a", "Book", url=bad_url)))
    assert result.ok and result.snapshot is not None and result.snapshot.beyond is not None
    assert result.snapshot.beyond.inspiration[0].url is None
    assert [i.code for i in result.issues if i.worksheet == "beyond_inspiration"] == ["invalid_url"]


def test_reading_items_warn_on_invalid_sort_order() -> None:
    result = run_content_pipeline(_workbook(_reading_row("a", "Book", url="", sort_order="first")))
    assert result.ok and result.snapshot is not None and result.snapshot.beyond is not None
    assert result.snapshot.beyond.inspiration[0].sort_order == 0
    assert [i.code for i in result.issues if i.worksheet == "beyond_inspiration"] == ["invalid_integer"]
