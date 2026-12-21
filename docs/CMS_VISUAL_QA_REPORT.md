# Phase 8.3.10 — CMS-Backed Visual QA Report

**Date:** 2026-03-11  
**Dataset:** In-memory CMS workbook (`backend/scripts/qa_cms_workbook.py`) — no live Google Sheets  
**API:** `python -m scripts.run_qa_api` (cache seeded from pipeline, no Google fetch)  
**Frontend:** Vite dev at `http://localhost:5173` (existing `VITE_API_BASE_URL`; **`.env` files not modified**)

---

## 1. Routes, themes, and viewports tested

| Route | Themes | Viewports (px) |
|-------|--------|----------------|
| `/` (homepage) | Light, Dark | 375, 390, 430, 768, 1024, 1280, 1440 |
| `/projects` (Project Archive) | Light, Dark | 375, 390, 430, 768, 1024, 1280, 1440 |

**Additional capture**

| Scenario | Screenshot |
|----------|------------|
| CMS cache not ready (503) | `screenshots-cms-qa/home-cache-unavailable-light-1280.png` |

**Automated (non-browser)**

- `python -m scripts.qa_cms_behavior_verify` — navigation, beyond backdrop, contact intro/methods, projects, hidden Journey, 503, project route independence
- `python scripts/qa_playwright_audit.py` — console/network on homepage + archive (1280)

---

## 2. Section results (homepage `/`)

| Section | Result | Notes |
|---------|--------|-------|
| Header & navigation | **Pass** | Brand `QA Portfolio`, CMS section links + `Projects` route |
| Hero | **Pass** | CMS name, tagline, intro, CTAs; hero image from CMS URL |
| Profile Overview | **Pass** | Identity + copy from API; activity lists empty (test data only — layout OK) |
| Featured Work | **Pass** | Intro, achievement row, featured project card (`Alpha`) |
| Journey | **Pass (sparse)** | Section renders; timelines empty — workbook has no experience/education/skills rows |
| Beyond | **Pass** | CMS backdrop image; philosophy body visible; interests/inspiration empty in dataset |
| Contact | **Pass** | CMS intro, email method, GitHub, resume, availability, form + terminal closing |

## Project Archive (`/projects`)

| Area | Result | Notes |
|------|--------|-------|
| Route & nav | **Pass** | Independent `site_routes` entry; archive loads when homepage sections use CMS |
| Layout (mobile → desktop) | **Pass** | No horizontal overflow observed in captures |
| Project detail / Ink cards | **Pass** | Light + dark themes; charcoal detail panel on paper background |
| Empty states | **N/A** | One published project in QA dataset |

---

## 3. CMS behavior verification

| Check | Result |
|-------|--------|
| Content from API (not fixtures) | **Pass** after API path fix (see §4) |
| Hidden sections (`journey` HIDE) | **Pass** (behavior script — omitted from `navigation.sections`) |
| Optional empty content | **Pass** — Journey activity, interests, inspiration empty without layout break |
| Beyond `experience_background` | **Pass** — `/images/PXL_20260228_084017159.PORTRAIT.jpg` |
| Contact methods | **Pass** — `ada@example.com` from `contact_methods` |
| Resume / social | **Pass** — resume resource + GitHub link |
| Project Archive vs homepage Work | **Pass** — `/projects` route present when Journey hidden |
| HTTP 503 UI | **Pass** — `CmsCacheUnavailable` (screenshot captured) |
| Env/fixture production fallback | **Pass** — no silent fixture fallback; stale `VITE_*` image keys in user `.env` are **not** used by CMS-driven hero/profile paths |

---

## 4. Issues found and fixes

### Fixed (CMS integration regression)

**Duplicate API prefix** — `cmsPortfolioApi.ts` requested `/api/v1/navigation` while `VITE_API_BASE_URL` already ends with `/api/v1`, producing `/api/v1/api/v1/...` and a broken homepage until navigation failed.

- **Fix:** Use paths relative to base (`/navigation`, `/hero`, etc.), consistent with `beyondApi` / `projectsApi`.
- **Test:** `frontend/src/services/cmsPortfolioApi.test.ts`
- **Action:** Re-captured all 28 screenshots after fix.

### Documented (not fixed in this phase)

| Issue | Severity | Notes |
|-------|----------|-------|
| React `fetchPriority` DOM warning on Hero `<img>` | Low | Pre-existing; console only, not CMS-specific |
| CORS `localhost` vs `127.0.0.1` | Dev ergonomics | Default backend CORS is `localhost:5173`; QA server sets both via `CORS_ORIGINS` env in `run_qa_api` only |
| Journey / profile activity sparse | Test data | Add worksheet rows in `qa_cms_workbook.py` later — not a UI defect |

No redesign or schema changes.

---

## 5. Visual checks (summary)

- **Overflow / clipping:** None observed on captured viewports  
- **Spacing / typography:** Consistent with design system on light and dark  
- **Images:** Hero, profile portrait, Beyond backdrop load from CMS URLs  
- **Ink cards:** Dark project detail + profile cards read correctly in both themes  
- **Mobile:** Stacked hero CTAs, hamburger header, full-width cards — OK at 375–430px  
- **Console:** No failed API requests after fix; one React prop warning (see above)

---

## 6. Screenshots

All full-page PNGs:

`docs/screenshots-cms-qa/`

Naming: `{home|projects}-{light|dark}-{width}.png` plus `home-cache-unavailable-light-1280.png`.

Machine-readable audit: `docs/screenshots-cms-qa/playwright-audit.json`

---

## 7. How to reproduce QA locally

```bash
# Terminal 1 — API (no Google)
cd backend
CONTENT_SCHEDULER_ENABLED=false python -m scripts.run_qa_api

# Terminal 2 — Frontend
cd frontend && npm run dev

# Optional — behavior checks
cd backend && python -m scripts.qa_cms_behavior_verify

# Optional — screenshots (requires: pip install playwright && playwright install chromium)
cd backend && python scripts/capture_cms_qa_screenshots.py
```

503 UI only:

```bash
cd backend && python -m scripts.run_qa_api_nocache
```

---

## 8. Test and build results

| Command | Result |
|---------|--------|
| `pytest -q` (backend) | **111 passed** |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass (existing `useProjects` hook warning) |
| `npm test` | **17 passed** |
| `npm run build` | Pass |
| `python -m scripts.qa_cms_behavior_verify` | **OK** |

---

## 9. Confirmations

- **No live Google Sheets** access  
- **No changes** to `backend/.env` or `frontend/.env`  
- **No** Contact Writer or schema changes  
- **Phase 8.3.10 complete** — do not proceed to live Sheets configuration in this phase