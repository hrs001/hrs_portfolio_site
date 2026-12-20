# API Documentation

**Status:** Planned contract. No endpoints implemented.

Serves **two frontend pages**: Portfolio (`/`) and Project Archive (`/projects`). Project **full detail** is for modal/overlay only—not a separate page route.

Base path: `/api/v1`  
Local base URL: `http://localhost:8000`  
Production API URL: **proposed** Render backend URL (awaiting approval)

## Conventions

- JSON; dates ISO 8601 (`YYYY-MM-DD` where applicable)
- **Data source:** All content endpoints read the backend **last-known-good cache** only—they do **not** trigger Google Sheets fetches per request ([`BACKEND_ARCHITECTURE.md`](./BACKEND_ARCHITECTURE.md)).
- **Publication:** Cached snapshot includes only effective `SHOW` content after Level 1 → 2 → 3 rules ([`GOOGLE_SHEETS_SCHEMA.md`](./GOOGLE_SHEETS_SCHEMA.md))
- `project_id` stable string (not necessarily URL-exposed)
- Errors: FastAPI-style `{ "detail": "..." }`

### Cache not ready

If no valid snapshot exists yet (e.g. first startup before a successful refresh), **content endpoints** return **`503 Service Unavailable`**. `GET /health` may still report process liveness.

---

## `GET /health`

Process liveness and **content cache status** (for ops and debugging).

```json
{
  "status": "ok",
  "content_cache": {
    "ready": true,
    "last_refresh_attempt_at": "2026-01-01T12:00:00Z",
    "last_refresh_success_at": "2026-01-01T12:00:00Z"
  }
}
```

When `ready` is `false`, content APIs return `503` until the first successful validated refresh completes.

---

## `GET /navigation`

**Purpose:** Fixed header and in-page nav on Portfolio.

Returns published sections only. Frontend omits links for absent section IDs.

```json
{
  "sections": [
    { "id": "hero", "label": "Home", "anchor": "hero" },
    { "id": "profile", "label": "Profile", "anchor": "profile" },
    { "id": "work", "label": "Work", "anchor": "work" },
    { "id": "journey", "label": "Journey", "anchor": "journey" },
    { "id": "beyond", "label": "Beyond", "anchor": "beyond" }
  ],
  "routes": [
    { "id": "projects", "label": "Projects", "path": "/projects" }
  ]
}
```

Labels may be sheet-driven later; structure stable.

---

## `GET /hero`

**Purpose:** Landing / Hero (Portfolio §01).

```json
{
  "name": "Harsh Srivastava",
  "tagline": "string",
  "introduction": "string",
  "background_image_url": "string | null",
  "config": {}
}
```

Returns **`404`** when `hero` section Level 1 is not `SHOW`. Returns **`503`** if content cache is not ready.

---

## `GET /profile`

**Purpose:** Profile Overview (§02). Includes **only published Level 2 components** and their data.

**Implementation (v0):** Serves validated rows from `backend/data/profile_snapshot.json` until the Phase 8 Sheets cache is live. Response shape: `ProfileResponse` in `backend/schemas/profile.py`.

```json
{
  "summary": {
    "professional_summary": "string",
    "specialisation": "string",
    "current_activities": "string",
    "project_status": "string"
  },
  "components": {
    "resume": {
      "visible": true,
      "label": "string",
      "file_url": "string"
    },
    "social_links": {
      "visible": true,
      "items": [
        { "id": "string", "label": "string", "url": "string", "icon": "string | null" }
      ]
    },
    "availability": {
      "visible": true,
      "status": "string",
      "detail": "string | null"
    },
    "contact_cta": {
      "visible": true,
      "label": "string",
      "href": "string"
    }
  }
}
```

`social_links.items[]` includes `platform` (icon mapping) and `sort_order`. Empty URLs are omitted server-side.

Shape may gain additional keyed components (`avatar`, etc.) matching `profile_components` sheet types. Keys with Level 2 not `SHOW` are **absent** from `components`, not `visible: false`.

---

## `GET /projects`

**Purpose:** Single project list for **Archive** and **Featured Work**.

**Implementation (v0):** Reads validated, visibility-filtered rows from `backend/data/projects_snapshot.json` via `ProjectsService` until the Phase 8 Sheets cache is live.

| Query | Behaviour |
| --- | --- |
| (none) | All **published and valid** projects, sorted by `archive_sort_order`, then title, then `project_id` |
| `featured=true` | Subset where `featured=true`, sorted by `featured_sort_order`, then title, then `project_id` |

**Publication rules (public responses):**

- `visibility_status` must be `SHOW`.
- Required: non-empty `project_id`, `title`, `short_description`, at least one `categories` entry, at least one `technologies` entry.
- `HIDE`, `DRAFT`, invalid, or incomplete rows are **omitted** (list) or **404** (detail).
- Archive ordering does **not** promote featured projects ahead of `archive_sort_order`.

**Response:** `{ "items": [ ProjectPublic, ... ] }`

**`ProjectPublic`** (list and detail share this contract):

| Field | Notes |
| --- | --- |
| `project_id` | |
| `title` | |
| `short_description` | Quick Overview — short summary |
| `categories` | At least one when published |
| `technologies` | At least one when published |
| `archive_sort_order` | |
| `featured`, `featured_sort_order`, `year` | Legacy / Featured Work metadata |
| `thumbnail_url` | Legacy metadata (not used by Archive Quick Overview UI) |
| `overview` | Quick Overview — project overview (Sheets: `summary`) |
| `objectives` | `string[]` |
| `key_features` | `string[]` — implementation highlights |
| `outcomes` | `string[]` — measurable impact lines |
| `github_url`, `demo_url` | External links |
| `problem_statement` | Optional legacy field |

Optional Quick Overview fields may be empty arrays or `null`; frontend omits empty sections.

---

## `GET /projects/{project_id}`

**Purpose:** Single **published** project for Archive Quick Overview and deep links.

**200:** `ProjectPublic` (same shape as list items).

**404:** Unknown id, `HIDE`, `DRAFT`, or invalid/incomplete published row.

---

## `GET /achievements`

**Purpose:** Achievements and impact block under Featured Work (§03B).

```json
{
  "items": [
    {
      "id": "string",
      "title": "string",
      "subtitle": "string | null",
      "description": "string | null",
      "metric": { "label": "string", "value": "string" } ,
      "year": 2024,
      "sort_order": 0
    }
  ]
}
```

---

## `GET /journey`

**Purpose:** Professional Journey (§04). May be split into sub-resources later; v1 composite:

```json
{
  "experience": [ { "id": "string", "title": "string", "organization": "string", "start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD | null", "description": "string", "sort_order": 0 } ],
  "education": [ { "id": "string", "institution": "string", "degree": "string", "start_date": "YYYY-MM-DD", "end_date": "YYYY-MM-DD | null", "details": "string | null", "sort_order": 0 } ],
  "skills": [
    { "id": "string", "category": "string", "items": ["string"], "sort_order": 0 }
  ],
  "certifications": [
    { "id": "string", "name": "string", "issuer": "string", "date": "YYYY-MM-DD | null", "sort_order": 0 }
  ],
  "leadership": [
    { "id": "string", "title": "string", "description": "string | null", "sort_order": 0 }
  ]
}
```

Sub-arrays empty when section hidden or no published rows. Entire endpoint **404** if `journey` section Level 1 not `SHOW`.

---

## `GET /beyond`

**Purpose:** Beyond Professional Work (§05) — structured snapshot (philosophy, interests, inspiration, contact, resources, terminal closing).

**Implementation (v0):** Serves `backend/data/beyond_snapshot.json` until the full Sheets cache pipeline is live. Response shape: `BeyondResponse` in `backend/schemas/beyond.py`.

---

## `POST /contact/messages`

**Purpose:** Public contact form submission.

**Body:** `name`, `email`, `message`, optional honeypot `website` (must be empty).

**Behaviour:** Validates input, applies in-memory rate limiting, appends to `Contact Messages` worksheet when `CONTACT_STORAGE_MODE=google_sheets`, otherwise stores in memory (development). Sends optional SMTP notification after successful storage; storage success is not rolled back if email fails.

**Response:** `{ "stored": true, "notification_sent": boolean, "message": string }`

---

## `GET /portfolio` (aggregate)

**Purpose:** One-shot bootstrap for the Portfolio page.

**Status:** **Proposed default (awaiting approval)** — implement alongside resource-specific endpoints. Composes published navigation, hero, profile, featured projects, achievements, journey, and beyond from the same cache snapshot as individual routes.

```json
{
  "navigation": { },
  "hero": { },
  "profile": { },
  "featured_projects": { "items": [] },
  "achievements": { "items": [] },
  "journey": { },
  "beyond": { "items": [] }
}
```

Omitted keys when section not published. Returns **`503`** if content cache is not ready.

Resource endpoints (`/hero`, `/profile`, …) remain available for Archive, tooling, and selective refetch.

---

## Visibility and errors

| Case | Response |
| --- | --- |
| Content cache not ready | **`503`** on content endpoints |
| Background refresh failed; prior cache exists | **`200`** (last-known-good) |
| Section not published | **`404`** on section resource (or absent key in `/portfolio`) |
| Project not published | **`404`** on detail |
| Invalid sheet row during refresh | Row **skipped and logged**; does not alone invalidate entire snapshot unless refresh aborts |

---

## Versioning

Breaking changes → `/api/v2`. OpenAPI at `/docs` when FastAPI exists.