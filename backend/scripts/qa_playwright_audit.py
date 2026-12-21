"""Console + API audit for CMS visual QA."""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path

BASE = "http://localhost:5173"
OUT = Path(__file__).resolve().parents[2] / "docs" / "screenshots-cms-qa"


async def main() -> int:
    from playwright.async_api import async_playwright

    findings: dict[str, object] = {"console_errors": [], "failed_requests": [], "checks": {}}

    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page(viewport={"width": 1280, "height": 1000})

        def on_console(msg):
            if msg.type != "error":
                return
            text = msg.text
            if "fetchPriority" in text and "React does not recognize" in text:
                findings.setdefault("console_warnings", []).append(text)
                return
            findings["console_errors"].append(text)

        def on_request_failed(req):
            findings["failed_requests"].append({"url": req.url, "failure": req.failure})

        page.on("console", on_console)
        page.on("requestfailed", on_request_failed)

        await page.goto(f"{BASE}/", wait_until="domcontentloaded", timeout=60_000)
        await page.wait_for_timeout(2000)
        findings["checks"]["brand_visible"] = await page.get_by_text("QA Portfolio").is_visible()
        findings["checks"]["hero_name"] = await page.get_by_role("heading", name="Ada Lovelace").is_visible()

        await page.goto(f"{BASE}/projects", wait_until="domcontentloaded")
        await page.wait_for_timeout(1500)
        findings["checks"]["archive_heading"] = await page.get_by_role(
            "heading",
            name="Project Archive",
        ).is_visible()

        await browser.close()

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "playwright-audit.json").write_text(json.dumps(findings, indent=2), encoding="utf-8")
    print(json.dumps(findings, indent=2))

    if findings["console_errors"] or findings["failed_requests"]:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))