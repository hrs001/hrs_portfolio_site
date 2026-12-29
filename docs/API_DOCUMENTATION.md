# API Documentation

Serves **two frontend pages**: Portfolio (`/`) and Project Archive (`/projects`). There is **no** separate project-detail page route; archive **Quick Overview** is the deep view.

Base path: `/api/v1`  
Local base URL: `http://localhost:8000`  
OpenAPI (when server running): `/docs`

**Content model:** [`GOOGLE_SHEETS_SCHEMA.md`](./GOOGLE_SHEETS_SCHEMA.md) (Phase 8.1 **closed**).  
**Cache behaviour (Phase 8 target):** [`BACKEND_ARCHITECTURE.md`](./BACKEND_ARCHITECTURE.md).

### Phase 8.1 approved contracts (summary)

| Topic | Approved behaviour |
| --- | --- |
| Profile | **`GET /profile`** = components only (implemented). **`GET /profile/overview`** = body + media (Phase 8). |
| Featured Work | **`GET /featured-work`** for intro / achievements / PoR / certs; **`GET /projects`** + **`GET /projects/{id}`** for Archive. |
| Beyond v1 | **Plain text** in sheet bodies — no Markdown API or rendering requirement. |
| Credentials | Separate **CMS read-only** and **Contact write** service accounts; backend only. |
| Project fields | **`thumbnail_url`**, **`problem_statement`** optional; not required for publication. |
| Header brand | From **`site_config.header_brand_name`** via **`GET /navigation`** (Phase 8). |
| Section `work` | Hides homepage Featured Work; **`/projects`** governed by **`site_routes`** only. |

---

## Endpoint status (final)

| Endpoint | Status | Data source today | After Phase 8 cache |
| --- | --- | --- | --- |
| `GET /health` | **Implemented** | Process only | + optional `content_cache` metadata |
| `GET /projects` | **Implemented** | `projects_snapshot.json` | Sheets → LKG cache; **unaffected** by section `work` |
| `GET /projects/{project_id}` | **Implemented** | Same | Same |
| `GET /projects?featured=true` | **Implemented** | Same | Returns **empty `items`** when section `work` not `SHOW` |
| `GET /profile` | **Implemented** | `profile_snapshot.json` | Components slice; primary resume from `personal_resources` |
| `GET /beyond` | **Implemented** | `beyond_snapshot.json` | Structured Beyond + Contact payload slices |
| `POST /contact/messages` | **Implemented** | Memory or Sheets append | **Contact write SA**; not CMS cache |
| `GET /navigation` | **Phase 8** (approved) | Hardcoded header | `sections` + `site_routes` + `site_config` |
| `GET /hero` | **Phase 8** (approved) | Fixture + Vite env | `hero_content` + composed name/tagline |
| `GET /profile/overview` | **Phase 8** (approved) | Fixtures + Vite env | `profile_fields`, `profile_activity`, `profile_media` |
| `GET /featured-work` | **Phase 8** (approved) | Fixture | Work tabs; **404** if section `work` not `SHOW` |
| `GET /journey` | **Phase 8** (approved) | Fixture | Journey tabs composite |
| `GET /portfolio` | **Phase 8** (optional) | — | Aggregate bootstrap |
| Content `503` / LKG | **Phase 8** (approved) | Files at startup | Validated cache required |

**Source of truth for response shapes**

- **Implemented routes:** `backend/schemas/*.py`
- **Phase 8 routes (approved, not implemented):** matching types in `frontend/src/types/` — JSON **snake_case**; frontend mappers use camelCase where needed.

---

## Conventions

- JSON; dates **`YYYY-MM-DD`** where applicable
- **Publication:** Public payloads include only effective **`SHOW`** rows after section → component → entry rules ([`GOOGLE_SHEETS_SCHEMA.md`](./GOOGLE_SHEETS_SCHEMA.md))
- `project_id`: stable string
- Errors: `{ "detail": "..." }`

### Cache not ready (Phase 8)

When no valid last-known-good snapshot exists, **content** `GET` endpoints return **`503`**. `GET /health` may still return `200` for process liveness.

When background refresh fails but a prior cache exists, responses remain **`200`** (last-known-good).

---

## `GET /health`

**Status:** Implemented.

**Purpose:** Process liveness.

**Response today** (`HealthResponse` in `backend/schemas/health.py`):

```json
{
  "status": "ok"
}
```

**Proposed (Phase 8):** extend with optional `content_cache` object (`ready`, `last_refresh_attempt_at`, `last_refresh_success_at`) for ops.

---

## `GET /navigation`

**Status:** Phase 8 (approved). **Not implemented** — header nav and brand are hardcoded in the frontend today.

**Purpose:** Published in-page sections, global routes, and header brand for `SiteHeader`.

```json
{
  "brand_name": "Harsh Srivastava",
  "sections": [
    { "id": "profile", "label": "Profile", "anchor": "profile" },
    { "id": "journey", "label": "Journey", "anchor": "journey" },
    { "id": "work", "label": "Work", "anchor": "work" },
    { "id": "beyond", "label": "Beyond", "anchor": "beyond" },
    { "id": "contact", "label": "Contact", "anchor": "contact" }
  ],
  "routes": [
    { "id": "projects", "label": "Projects", "path": "/projects" }
  ]
}
```

- `brand_name` from `site_config.header_brand_name` when `SHOW`.
- Omits sections/routes whose Level 1 row is not effective `SHOW`.
- `hero` may be omitted from nav while still served by `GET /hero` (landing only).
- **`site_routes`** controls **`/projects`** independently of section **`work`** (hiding `work` does not remove Projects route).

**Errors:** `503` if cache not ready.

---

## `GET /hero`

**Status:** Phase 8 (approved). **Not implemented** — `heroContentDevFixture` + `VITE_HERO_IMAGE_*` today.

**Purpose:** Landing / Hero copy and background image metadata.

**Response shape** (aligns with `HeroContent` + `HeroImageConfig` in `frontend/src/types/hero.ts`):

```json
{
  "name": "string",
  "tagline": "string",
  "introduction": "string",
  "explore_cta_label": "Explore My Work",
  "contact_cta_label": "Get in Touch",
  "background_image": {
    "url": "string | null",
    "alt": "string",
    "object_position": "string | null"
  }
}
```

- **`name`:** composed from `profile_fields.name` (see schema — not stored on `hero_content`).
- **`tagline`:** `hero_content.hero_tagline_override` or profile tagline.

**Errors:** `404` if section `hero` not `SHOW`; `503` if cache not ready.

---

## `GET /profile`

**Status:** Implemented (connections slice only).

**Purpose:** Level‑2 **profile components** used for availability, optional connection strip, and mappers—not full Profile Overview body copy.

**Data today:** `backend/data/profile_snapshot.json` via `get_profile_snapshot()`.

**Response** (`ProfileResponse` in `backend/schemas/profile.py`):

```json
{
  "components": {
    "resume": {
      "label": "Download Resume",
      "file_url": "/files/resume.pdf"
    },
    "social_links": {
      "items": [
        {
          "id": "social-li",
          "platform": "linkedin",
          "label": "LinkedIn",
          "url": "https://example.com",
          "icon": null,
          "sort_order": 1
        }
      ]
    },
    "availability": {
      "status": "Open to collaborations",
      "detail": "Remote-friendly"
    },
    "contact_cta": {
      "label": "Get in Touch",
      "href": "#contact"
    }
  }
}
```

**Rules**

- Keys with Level 2 not `SHOW` are **absent** from `components` (not `visible: false`).
- Empty URLs stripped server-side for social items.
- **`resume.file_url`:** from primary `personal_resources` row when Phase 8 cache is live; snapshot may set explicitly today.
- **`availability`** remains on this Profile endpoint. Contact no longer renders it; Profile still consumes it. Social links on Contact come from **`GET /beyond`** (Phase 8: canonical `social_links` tab with `display_surfaces`).

**Errors:** `503` when cache not ready (Phase 8). Section `profile` `HIDE`/`DRAFT` may yield empty `components` or `404` per implementation choice (documented in Phase 8 build).

---

## `GET /profile/overview`

**Status:** Phase 8 (approved). **Not implemented** — `buildProfileOverviewData()` + fixtures + Vite env today.

**Relationship:** **`GET /profile`** (implemented) remains the **components-only** endpoint; clients that need Profile Overview layout fetch **both** `/profile/overview` and `/profile` when Phase 8 is live.

**Purpose:** Profile Overview identity, introduction, activity panels, portrait, logo.

**Response shape** (aligns with `ProfileOverviewData` in `frontend/src/types/profile.ts`; snake_case JSON):

```json
{
  "identity": {
    "name": "string",
    "tagline": "string",
    "location": "string",
    "specialisations": ["string"]
  },
  "introduction": {
    "headline": "string",
    "introduction": "string",
    "profile_content": "string"
  },
  "activity": {
    "currently_working_on": [{ "id": "string", "title": "string", "detail": "string | null" }],
    "upcoming_projects": [{ "id": "string", "title": "string", "detail": "string | null" }]
  },
  "image": {
    "src": "string | null",
    "alt": "string",
    "object_position": "50% 15%"
  },
  "logo": {
    "src": "string | null",
    "alt": "string"
  }
}
```

**Errors:** `404` if section `profile` not `SHOW`; `503` if cache not ready.

---

## `GET /projects`

**Status:** Implemented.

**Purpose:** Single project list for **Archive** (`featured` omitted) and **Featured Work** (`featured=true`).

**Data today:** `backend/data/projects_snapshot.json` via `ProjectsService`.

| Query | Behaviour |
| --- | --- |
| (none) | All **published and valid** projects, sorted by `archive_sort_order`, then title, then `project_id` — **Project Archive** (independent of section `work`) |
| `featured=true` | Subset with `featured=true`, sorted by `featured_sort_order`, then title, then `project_id` — **empty list** when section `work` is not effective `SHOW` (Phase 8); today returns featured rows regardless of section |

**Publication rules**

- `visibility_status` must be `SHOW`.
- Required for publication: non-empty `project_id`, `title`, `short_description`, ≥1 `categories`, ≥1 `technologies`.
- **`thumbnail_url`** and **`problem_statement`** are **optional** and never required for publication.
- `HIDE`, `DRAFT`, invalid, or incomplete rows **omitted** (list) or **404** (detail).
- **Section `work`:** does **not** gate **`GET /projects`** (archive). Gates homepage Featured strip via `featured=true` and **`GET /featured-work`**. **`/projects`** nav visibility uses **`site_routes`** only.

**Response:** `{ "items": [ ProjectPublic, ... ] }`

### `ProjectPublic`

Defined in `backend/schemas/projects.py` (list and detail share this shape):

| Field | Notes |
| --- | --- |
| `project_id` | |
| `title` | |
| `short_description` | Quick Overview — short summary |
| `categories` | ≥1 when published |
| `technologies` | ≥1 when published |
| `archive_sort_order` | |
| `featured`, `featured_sort_order` | Featured strip |
| `year` | Optional metadata |
| `thumbnail_url` | Optional; not used by Archive Quick Overview UI today |
| `overview` | Quick Overview — maps from Sheets `summary` |
| `objectives`, `key_features`, `outcomes` | `string[]` |
| `github_url`, `demo_url` | |
| `problem_statement` | Optional; Quick Overview UI omits today |

Empty optional arrays/`null` are allowed; frontend hides empty Quick Overview sections.

---

## `GET /projects/{project_id}`

**Status:** Implemented.

**200:** `ProjectPublic`.  
**404:** Unknown id, not published, or invalid row.

---

## `GET /featured-work`

**Status:** Phase 8 (approved). **Not implemented** — `featuredWorkContentFixture` today. Featured **project cards** use `GET /projects?featured=true` (separate from this endpoint).

**Purpose:** Featured Work intro, achievements, positions of responsibility, certifications.

**Response shape** (aligns with `FeaturedWorkContent` in `frontend/src/types/work.ts`):

```json
{
  "intro": {
    "title": "string",
    "introduction": "string"
  },
  "achievements": [
    {
      "id": "string",
      "competition_name": "string",
      "rank": "string | null",
      "description": "string | null",
      "sort_order": 0
    }
  ],
  "positions": [
    {
      "id": "string",
      "role_title": "string",
      "organization": "string",
      "start_date": "YYYY-MM-DD",
      "end_date": "YYYY-MM-DD | null",
      "is_present": true,
      "responsibilities": ["string"],
      "outcomes": "string | null",
      "sort_order": 0
    }
  ],
  "certifications": [
    {
      "id": "string",
      "name": "string",
      "issuer": "string",
      "issue_date": "YYYY-MM-DD | null",
      "expiry_date": "YYYY-MM-DD | null",
      "verification_url": "string | null",
      "sort_order": 0
    }
  ]
}
```

**Errors:** `404` if section `work` not `SHOW`; `503` if cache not ready.

---

## `GET /journey`

**Status:** Phase 8 (approved). **Not implemented** — `journeyContentFixture` today.

**Purpose:** Professional Journey section (matches `JourneyContent` in `frontend/src/types/journey.ts`).

```json
{
  "professional_intro": { "title": "string", "introduction": "string" },
  "academic_intro": { "title": "string", "introduction": "string" },
  "technical_intro": { "title": "string", "introduction": "string" },
  "experience": [
    {
      "id": "string",
      "organization": "string",
      "role": "string",
      "start_date": "YYYY-MM-DD",
      "end_date": "YYYY-MM-DD | null",
      "is_present": false,
      "company_introduction": "string | null",
      "projects": [
        {
          "project_id": "string",
          "responsibilities": ["string"],
          "achievements": [{ "id": "string", "text": "string", "highlight": "string | null" }]
        }
      ],
      "responsibilities": ["string"],
      "achievements": [{ "id": "string", "text": "string", "highlight": "string | null" }],
      "associated_project_ids": ["string"]
    }
  ],
  "education": [
    {
      "id": "string",
      "institution": "string",
      "degree": "string",
      "start_date": "YYYY-MM-DD",
      "end_date": "YYYY-MM-DD | null",
      "is_present": false,
      "cgpa": "string | null",
      "coursework": ["string"],
      "additional_details": "string | null"
    }
  ],
  "skill_categories": [{ "id": "string", "title": "string", "sort_order": 0 }],
  "skills": [{ "id": "string", "name": "string", "category_id": "string", "sort_order": 0 }]
}
```

- When `projects` is non-empty, company-level `responsibilities` / `achievements` are typically empty (frontend pattern).
- `associated_project_ids` derived from contribution rows at cache-build time.

**Errors:** `404` if section `journey` not `SHOW`; `503` if cache not ready.

---

## `GET /beyond`

**Status:** Implemented.

**Purpose:** Beyond philosophy/interests/inspiration **plus** Contact-adjacent payload (contact methods, social links for Contact surface, personal resources, terminal closing).

**Data today:** `backend/data/beyond_snapshot.json`.

**Response** (`BeyondResponse` in `backend/schemas/beyond.py`):

```json
{
  "philosophy": [
    {
      "id": "string",
      "variant": "quote",
      "body": "string",
      "emphasis": ["string"],
      "sort_order": 0
    }
  ],
  "interests": [
    {
      "interest_id": "string",
      "title": "string",
      "description": "string",
      "image_url": "string | null",
      "icon": "string",
      "layout_variant": "default",
      "sort_order": 0
    }
  ],
  "inspiration": [
    {
      "id": "string",
      "title": "string",
      "category": "string",
      "attribution": "string | null",
      "cover_image_url": "string | null",
      "display_cover_url": "string | null",
      "description": "string | null",
      "reflection": "string | null",
      "url": "string | null",
      "sort_order": 0
    }
  ],
  "contact": {
    "email": "string | null",
    "methods": [
      { "id": "string", "kind": "email", "label": "Email", "value": "user@example.com", "sort_order": 0 }
    ]
  },
  "social_links": [
    { "id": "string", "platform": "linkedin", "label": "LinkedIn", "url": "https://…", "icon": null, "sort_order": 0 }
  ],
  "personal_resources": [
    {
      "id": "string",
      "title": "string",
      "description": "string | null",
      "url": "string",
      "category": "string | null",
      "document_type": "resume",
      "sort_order": 0
    }
  ],
  "terminal_closing": {
    "sign_off": "string",
    "command_line": "string"
  },
  "experience_background": {
    "image_url": "string | null",
    "image_alt": "string"
  }
}
```

**Formatting (v1):** All text fields (`body`, `description`, `reflection`, etc.) are **plain text** from Sheets — **no Markdown** rendering in v1.

**Phase 8 cache notes**

- Beyond **section backdrop:** `experience_background` from `beyond_section_config` (`config_key=experience_background_image`).
- **`philosophy`:** quote entries only. `SHOW` rows with `variant=quote` are included, ascending by `sort_order`. `principle` rows remain in Sheets but are omitted from the API and snapshot.
- **`social_links` / `personal_resources` / `contact.methods` / `terminal_closing`:** built from contact/beyond tabs; subject to section **`contact`** cascade for contact slices and **`beyond`** for philosophy/interests/inspiration.
- **`inspiration`:** reading entries for the Beyond dock. `attribution` is the author. Only `SHOW` rows are included, ascending by `sort_order`. `url` is an absolute http(s) URL or `null`. Legacy fields (`category`, cover images, `description`, `reflection`) remain in the response for compatibility but are not rendered.
- **`social_links`:** filtered from canonical tab where `display_surfaces` contains `contact`.

**Errors:** `404` if section `beyond` not `SHOW` (philosophy/interests/inspiration); contact slices follow section `contact`; `503` when cache not ready.

---

## `POST /contact/messages`

**Status:** Implemented.

**Purpose:** Public contact form.

**Body** (`ContactMessageCreate` in `backend/schemas/contact.py`):

| Field | Required |
| --- | --- |
| `name` | yes |
| `email` | yes |
| `message` | yes |
| `website` | no (honeypot; must be empty) |

**Behaviour:** Validates input, rate limits in memory, stores in memory **or** appends to **`Contact Messages`** via the **Contact write service account** when `CONTACT_STORAGE_MODE=google_sheets`. Optional SMTP notification after storage. **Not** part of CMS read cache or scheduled refresh.

**Response** (`ContactMessageStored`):

```json
{
  "stored": true,
  "notification_sent": false,
  "message": "string"
}
```

**Not** part of portfolio read cache.

---

## `GET /portfolio` (aggregate)

**Status:** Proposed (optional Phase 8). **Not implemented.**

**Purpose:** One-shot bootstrap composing published `navigation`, `hero`, `profile/overview`, `profile` components, `featured-work`, `projects?featured=true`, `journey`, and `beyond` slices from the same cache.

Omitted keys when section not published. **`503`** if cache not ready.

Individual resource endpoints remain supported for Archive and selective refetch.

---

## Visibility and errors

| Case | Response |
| --- | --- |
| Content cache not ready (Phase 8) | **`503`** on content `GET` routes |
| Background refresh failed; prior cache exists | **`200`** (last-known-good) |
| Section not published | **`404`** on section resource (or absent aggregate key) |
| Project not published | **`404`** on `GET /projects/{id}` |
| Invalid sheet row during refresh | Row **skipped and logged** |

---

## Phase 8.1 closure

All seven user-approved architectural decisions are reflected in this document and [`GOOGLE_SHEETS_SCHEMA.md`](./GOOGLE_SHEETS_SCHEMA.md). **No unresolved API contract decisions** remain before Phase 8.2.

---

## Versioning

Breaking JSON changes → `/api/v2`. Live OpenAPI: `/docs` when Uvicorn is running.