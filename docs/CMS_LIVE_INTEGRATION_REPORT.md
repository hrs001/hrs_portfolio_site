# Phase 8.3.11 — Live Google Sheets CMS Integration Report

**Date:** 2026-12-21  
**Spreadsheet ID:** `152uPB6MDF5tLUhJWQSqcBJOKmRe5wdsqzIlc7SDixbA`

---

## 1. Configuration status

| Setting | Value |
|---------|--------|
| `GOOGLE_SPREADSHEET_ID` | Set in `backend/.env` (see spreadsheet ID above) |
| `GOOGLE_SERVICE_ACCOUNT_CREDENTIALS_PATH` | `/Users/harshsrivastava/.config/hrs-portfolio/hrs-cms-reader.json` |
| `CONTENT_SCHEDULER_ENABLED` | `true` |
| `CONTENT_SCHEDULER_LEADER` | `true` |
| `CONTENT_REFRESH_INTERVAL_SECONDS` | `60` |

`frontend/.env` — **not modified**.

Contact Writer — **not configured**:

| Setting | Value |
|---------|--------|
| `CONTACT_STORAGE_MODE` | Unset in `backend/.env` (defaults to `memory`) |
| `CONTACT_SPREADSHEET_ID` | `null` |
| `CONTACT_SERVICE_ACCOUNT_CREDENTIALS_PATH` | `null` |

Local venv: `pip install -e ".[cms]"` applied so Google + APScheduler deps are available for live reads (not committed to repo).

---

## 2. Credential verification

- Path: `/Users/harshsrivastava/.config/hrs-portfolio/hrs-cms-reader.json`
- File exists and is readable (size ~2.4 KB; **contents not logged or stored**)
- CMS scope unchanged: `https://www.googleapis.com/auth/spreadsheets.readonly` (`integrations/google_sheets_cms.py`)

---

## 3. Live Google fetch

| Metric | Result |
|--------|--------|
| Fetch | **Success** |
| Worksheets returned | **32 / 32** |
| Missing expected tabs | **None** |
| Contact Messages tab | Not in CMS batch (Contact Writer only) |

Helper script: `backend/scripts/live_cms_refresh_report.py` (summary JSON only).

---

## 4. Content pipeline

| Metric | Result |
|--------|--------|
| `pipeline_ok` | **true** |
| Fatal issues | **0** |
| Non-fatal issues | **0** |
| Snapshot published | **Yes** |

**Spreadsheet content state (not a code defect):** The workbook has **headers but no data rows** on key tabs, so published content is empty and all sections are unpublished:

| Worksheet | Finding |
|-----------|---------|
| `sections` | **0 data rows** → `section_visibility` all `false` |
| `site_config` | **0 data rows** → `brand_name` empty |
| `site_routes` | No routes in API response |
| `projects` | **0 published items** |

No schema or pipeline bypass was applied. Populate `sections` (e.g. `SHOW` rows for hero, profile, …) and `site_config` (`header_brand_name`) in Google Sheets to serve live homepage content.

---

## 5. Cache readiness

After startup refresh (`uvicorn main:app`):

```json
{
  "ready": true,
  "last_refresh_succeeded": true,
  "last_refresh_success_at": "2026-12-21T01:38:18.164392Z",
  "last_error": null
}
```

Scheduler: started per `CONTENT_SCHEDULER_ENABLED=true` on app lifespan.

---

## 6. API endpoint results (live cache)

| Endpoint | HTTP | Notes |
|----------|------|-------|
| `GET /api/v1/health` | **200** | `content_cache.ready: true` |
| `GET /api/v1/navigation` | **200** | Empty `brand_name`, `sections`, `routes` (sheet data) |
| `GET /api/v1/hero` | **404** | Section not published |
| `GET /api/v1/profile` | **404** | Section not published |
| `GET /api/v1/profile/overview` | **404** | Section not published |
| `GET /api/v1/featured-work` | **404** | Section not published |
| `GET /api/v1/journey` | **404** | Section not published |
| `GET /api/v1/beyond` | **404** | Section not published |
| `GET /api/v1/projects` | **200** | `items: []` |
| `GET /api/v1/projects/{id}` | **404** | No published projects |

Responses come from **live Sheets** via cache (not QA fixtures). Empty/404 reflects spreadsheet rows, not mock data.

---

## 7. Frontend verification

- Dev app: `http://localhost:5173` → `VITE_API_BASE_URL=http://localhost:8000/api/v1`
- **Homepage:** Header only (fallback brand “Portfolio”); no CMS sections (empty navigation) — expected until `sections` tab is filled.
- **Project Archive (`/projects`):** Loads; **“No projects”** empty state from live API.
- **Themes:** Toggle present; no fixture fallback observed.
- **QA dataset** (“QA Portfolio”, Ada Lovelace): **not** shown — confirms live API path.

---

## 8. Last-known-good (LKG)

Live production cache was **not** cleared or corrupted.

Isolated verification:

- `tests/test_content_cache.py` — failed attempt preserves snapshot
- `tests/test_content_refresh.py` — failed fetch/pipeline with existing cache
- `tests/test_cms_api_endpoints.py::test_lkg_served_after_failed_refresh_attempt` — **passed**

---

## 9. Test and build results

| Suite | Result |
|-------|--------|
| `pytest -q` (backend) | **111 passed**, 2 skipped (`missing google deps` tests when `[cms]` installed) |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass (existing `useProjects` hook warning) |
| `npm test` | 17 passed |
| `npm run build` | Pass |

---

## 10. Confirmations

- Live Google Sheets **read** performed for CMS only  
- Credential JSON **never** printed or committed  
- Contact Writer settings and credentials **untouched**  
- No spreadsheet edits, no pipeline/schema changes  

**Next step (content, not code):** Add `sections` and `site_config` rows in the CMS spreadsheet (template: `docs/templates/Google_Sheets_CMS_Template.xlsx`), then wait for refresh or restart API.

**Phase 8.3.11 complete** — Contact Writer integration out of scope.