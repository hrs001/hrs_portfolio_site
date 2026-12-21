"""Non-browser CMS behavior checks for Phase 8.3.10 (no Google Sheets)."""

from __future__ import annotations

import sys

from fastapi.testclient import TestClient

from core.app import create_app
from core.content_runtime import get_content_cache, reset_content_cache_for_tests
from core.lifespan import create_cms_lifespan
from scripts.qa_cms_workbook import build_qa_visual_workbook, build_qa_workbook_journey_hidden
from scripts.run_qa_api import _qa_refresh_runner
from services.content_pipeline import run_content_pipeline
from core.settings import get_settings


def _client_with_workbook(workbook) -> TestClient:
    reset_content_cache_for_tests()

    def runner(cache, settings):
        del settings
        from services.content_refresh import refresh_content_cache

        return refresh_content_cache(cache, lambda: workbook)

    app = create_app(
        lifespan=create_cms_lifespan(
            refresh_runner=runner,
            settings_factory=get_settings,
            cache_factory=get_content_cache,
        ),
    )
    return TestClient(app)


def main() -> int:
    failures: list[str] = []

    # 503 when cache never published
    reset_content_cache_for_tests()
    from scripts.run_qa_api_nocache import empty_cache_lifespan

    empty_app = create_app(lifespan=empty_cache_lifespan)
    with TestClient(empty_app) as client:
        assert client.get("/api/v1/navigation").status_code == 503

    wb = build_qa_visual_workbook()
    pipe = run_content_pipeline(wb)
    if not pipe.ok or pipe.snapshot is None:
        failures.append("QA workbook failed pipeline validation")
    else:
        snap = pipe.snapshot
        if snap.hero is None or not snap.hero.background_image.url:
            failures.append("Hero image missing from QA workbook snapshot")
        bg = snap.beyond_section_config
        if not bg or bg[0].image_url != "/images/PXL_20260228_084017159.PORTRAIT.jpg":
            failures.append("Beyond backdrop not in QA snapshot")

    with _client_with_workbook(wb) as client:
        nav = client.get("/api/v1/navigation")
        if nav.status_code != 200:
            failures.append(f"navigation status {nav.status_code}")
        else:
            section_ids = {s["id"] for s in nav.json()["sections"]}
            if "journey" not in section_ids:
                failures.append("journey missing from navigation")

        beyond = client.get("/api/v1/beyond")
        if beyond.status_code != 200:
            failures.append(f"beyond status {beyond.status_code}")
        else:
            body = beyond.json()
            if body.get("experience_background", {}).get("image_url") is None:
                failures.append("beyond.experience_background missing")
            if not body.get("contact_section_intro"):
                failures.append("contact_section_intro missing")
            methods = body.get("contact", {}).get("methods") or []
            if not methods:
                failures.append("contact methods empty")

        projects = client.get("/api/v1/projects")
        if projects.status_code != 200 or not projects.json().get("items"):
            failures.append("projects list empty or failed")

    with _client_with_workbook(build_qa_workbook_journey_hidden()) as client:
        nav = client.get("/api/v1/navigation").json()
        section_ids = {s["id"] for s in nav["sections"]}
        if "journey" in section_ids:
            failures.append("hidden journey still in navigation")
        routes = [r["path"] for r in nav.get("routes", [])]
        if "/projects" not in routes:
            failures.append("project archive route missing while work visible")

    _qa_refresh_runner(get_content_cache(), get_settings())

    if failures:
        for item in failures:
            print(f"FAIL: {item}", file=sys.stderr)
        return 1
    print("OK: CMS behavior checks passed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())