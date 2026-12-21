"""
Capture CMS QA screenshots via Playwright (dev dependency for QA only).

Install once: pip install playwright && playwright install chromium
Run from repo root with QA API + Vite dev server up.
"""

from __future__ import annotations

import asyncio
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
OUT = REPO / "docs" / "screenshots-cms-qa"
BASE = "http://localhost:5173"

VIEWPORTS = [375, 390, 430, 768, 1024, 1280, 1440]
ROUTES = [("/", "home"), ("/projects", "projects")]
THEMES = [("light", "light"), ("dark", "dark")]


async def main() -> int:
    try:
        from playwright.async_api import async_playwright
    except ImportError:
        print("Install playwright: pip install playwright && playwright install chromium", file=sys.stderr)
        return 2

    OUT.mkdir(parents=True, exist_ok=True)

    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for theme_name, theme_slug in THEMES:
            for route, route_slug in ROUTES:
                for width in VIEWPORTS:
                    height = 900 if width < 768 else 1000
                    page = await browser.new_page(viewport={"width": width, "height": height})
                    await page.add_init_script(
                        f"localStorage.setItem('hrs-portfolio-theme', '{theme_name}');",
                    )
                    url = f"{BASE}{route}"
                    await page.goto(url, wait_until="domcontentloaded", timeout=60_000)
                    await page.wait_for_timeout(1200)
                    fname = f"{route_slug}-{theme_slug}-{width}.png"
                    await page.screenshot(path=str(OUT / fname), full_page=True)
                    await page.close()
                    print(f"saved {fname}")
        await browser.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))