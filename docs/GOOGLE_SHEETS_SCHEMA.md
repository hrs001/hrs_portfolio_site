# Google Sheets Schema

**Status:** Phase 8.1 **closed** — approved workbook design (documentation only; no live spreadsheet or read integration in repo yet). Ready for **Phase 8.2** (workbook creation).

**Related:** [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md) (implemented vs proposed endpoints), [`BACKEND_ARCHITECTURE.md`](./BACKEND_ARCHITECTURE.md) (cache + scheduler).

---

## Architecture: Option A

- **React** implements fixed component types (`HeroSection`, `ProfileIdentity`, `FeaturedProjectCard`, `PhilosophySection`, …).
- **Sheets** supply copy, URLs, `visibility_status`, ordering, featured flags, and whitelisted metadata (image alt, layout variant, CTA labels).
- **No** generic HTML/layout engine driven by sheet strings.
- **New visual component type** → new React component + update this document and the component registry below.

### Content cache (Phase 8 pipeline)

- Backend refreshes on a schedule from this workbook, validates rows, applies **section → component → entry** cascading, and **atomically** swaps an in-memory **last-known-good** cache.
- Public HTTP handlers read **cache only** (not Sheets per request).
- A failed full refresh **must not** replace a good cache with a bad snapshot.
- **`Contact Messages`** is **append-only** for form submissions and is **not** part of the portfolio publish cache.

### Images and files

- Sheets store **public URLs** (HTTPS or site-relative paths such as `/images/…`, `/files/…`) plus **alt text** and display metadata (`object_position`, `layout_variant`, etc.).
- Binary files live on a **stable public asset host** or the deployed frontend static bundle—not in the workbook.
- No image bytes in cells.

---

## Architectural decisions (Phase 8.1 — approved)

### Content & API shape

| # | Decision |
| --- | --- |
| 1 | **`GET /profile/overview`** (identity, introduction, activity, media) is a **separate** Phase 8 endpoint. **`GET /profile`** remains **components only** (`resume`, `social_links`, `availability`, `contact_cta`). |
| 2 | **`GET /featured-work`** supplies Featured Work intro, achievements, positions, certifications. **`GET /projects`** and **`GET /projects/{project_id}`** remain the **Project Archive** contract (unchanged). |
| 3 | **Beyond / Contact copy v1:** **plain text only** in all body fields. **No** Markdown columns, **no** Markdown rendering requirement in v1. |
| 4 | **`problem_statement`** and **`thumbnail_url`** stay on `projects` and in `ProjectPublic` as **optional** fields. They are **never** required for publication. |
| 5 | **Header brand:** `site_config` row `config_key=header_brand_name` is the source for the site header brand when cache-driven nav ships (Phase 8). |
| 6 | **Section `work` visibility:** When `sections.work` is not effective `SHOW`, the **Featured Work homepage block** is hidden (`GET /featured-work` → **404**; `GET /projects?featured=true` → **empty list**). **`GET /projects`** (archive list) and detail remain available unless gated otherwise—**`/projects` nav and access** are controlled only by **`site_routes`**, not by section `work`. |

### Data model & security (unchanged principles)

| # | Decision |
| --- | --- |
| 7 | **One canonical `social_links` tab** with `display_surfaces` (`profile`, `contact`, or both). Mapper projects into `GET /profile` and `GET /beyond` caches. |
| 8 | **One canonical `personal_resources` tab**; **`is_primary_resume=TRUE`** (at most one published) drives `GET /profile` → `components.resume.file_url`; published resume rows also feed Contact **Resume Library** via `GET /beyond` → `personal_resources`. |
| 9 | **Image URLs + metadata in Sheets**; binary assets on CDN / stable public paths (`/images/…`, `/files/…`). |
| 10 | **Name source of truth:** `profile_fields.name`; Hero composes name at cache-build (see [Identity and hero copy](#identity-and-hero-copy)). |
| 11 | Fixed React component types only—no spreadsheet-driven HTML/layout. |
| 12 | **Visibility cascade** section → component → entry; **last-known-good** cache; `HIDE` / `DRAFT` never in public APIs. |
| 13 | **Two Google service accounts:** (A) **read-only CMS** — Viewer on all CMS read tabs; (B) **Contact write** — append **only** to `Contact Messages`. **Never** expose credentials to the frontend. |
| 14 | **`Contact Messages`** is append-only, **excluded** from scheduled CMS cache refresh. |

---

## Visibility model

### Column: `visibility_status`

Dropdown on every visibility-controlled row:

| Value | Meaning | Public API |
| --- | --- | --- |
| `SHOW` | Eligible after parent rules | May appear |
| `HIDE` | Intentionally off site | **Excluded** |
| `DRAFT` | Work in progress | **Excluded** |

### Three levels

| Level | Controls | Examples |
| --- | --- | --- |
| **1 — Section** | Portfolio regions + archive route | `hero`, `profile`, `journey`, `work`, `beyond`, `contact` |
| **2 — Component** | Blocks gated as a unit | `profile_components.social_links`, `profile_components.availability` |
| **3 — Entry** | List rows | projects, social links, experience rows |

**Cascade:**

1. If **section** Level 1 is not effective `SHOW`, no rows for that section appear in cache or APIs (including children marked `SHOW`).
2. If **component** Level 2 is not effective `SHOW`, that block and its child entries are omitted.
3. **Entry** must be `SHOW` and pass field validation.

**Projects** additionally require publication rules (non-empty title, `short_description`, ≥1 category, ≥1 technology). **`thumbnail_url`** and **`problem_statement`** are **never** part of publication validation.

**Featured** is separate from visibility: `featured=TRUE` on a **published** project row; the homepage Featured strip is served only when section **`work`** is effective `SHOW` (see approved decision #6).

---

## Validation dropdowns (recommended Sheets data validation)

| Column / context | Allowed values |
| --- | --- |
| `visibility_status` (all CMS tabs) | `SHOW`, `HIDE`, `DRAFT` |
| `sections.section_id` | `hero`, `profile`, `journey`, `work`, `beyond`, `contact` |
| `profile_activity.list_key` | `currently_working_on`, `upcoming_projects` |
| `profile_media.media_id` | `portrait`, `logo` |
| `profile_components.component_id` | `resume`, `social_links`, `availability`, `contact_cta` |
| `profile_components.component_type` | `ResumeButton`, `SocialLinks`, `AvailabilityIndicator`, `ContactCta` |
| `social_links.platform` | `linkedin`, `github`, `kaggle`, `huggingface` (+ extend in registry) |
| `social_links.display_surfaces` | Subset of `profile`, `contact` (comma-separated) |
| `personal_resources.document_type` | `resume`, `cover_letter`, `other` |
| `projects.featured` | `TRUE`, `FALSE` |
| `journey_section_intros.intro_key` | `professional`, `academic`, `technical` |
| `experience_achievements.parent_type` | `experience`, `experience_project` |
| `beyond_philosophy.variant` | `quote`, `principle` |
| `beyond_interests.layout_variant` | `default`, `wide`, `tall`, `feature` |
| `contact_methods.kind` | `email`, `phone`, `whatsapp`, `url`, `link` |
| `project_links.link_kind` | `github`, `demo` |
| `beyond_section_config.config_key` | `experience_background_image` |
| `contact_copy.copy_key` | `section_intro` |
| `site_config.config_key` | `header_brand_name` (required row for sheet-driven header) |

---

## Identity and hero copy

| Field | Source of truth | Hero behaviour |
| --- | --- | --- |
| **Name** | `profile_fields` → `field_key=name` | `GET /hero` uses profile name always. `hero_content` has **no** name column. |
| **Tagline** | `profile_fields` → `tagline` | If `hero_content.hero_tagline_override` is non-empty, Hero uses override; else profile tagline. |
| **Introduction** | `hero_content.introduction` | Hero-only short intro; Profile uses `profile_fields` / introduction keys (longer-form). |
| **Location, specialisations** | `profile_fields` | Profile Overview only. |

This keeps one canonical name while allowing a shorter hero line and optional tagline override.

---

## Workbook conventions

- One workbook; `GOOGLE_SPREADSHEET_ID` in backend env.
- **Row 1** = exact column headers below (case-sensitive).
- Stable string ids per tab (`section_id`, `project_id`, `id`, …).
- Sort columns are integers, ascending: `display_order`, `sort_order`, `archive_sort_order`, `featured_sort_order`.
- **Comma-separated lists** in cells: `categories`, `technologies`, `specialisations`, `coursework`, `responsibilities`, `display_surfaces`, `emphasis` (where noted).
- **Dates:** `YYYY-MM-DD` (ISO).
- **Booleans:** `TRUE` / `FALSE` (Sheets checkbox).
- `config_json`: optional small JSON string for component options—**no HTML**.

### Service account access (approved)

| Account | Scope | Workbook access |
| --- | --- | --- |
| **CMS read** (scheduled cache) | Read-only | **Viewer** on all **32 CMS read tabs** below |
| **Contact write** (`POST /contact/messages`) | Append-only | **Editor** on **`Contact Messages`** tab only (same or different spreadsheet) |

Credentials live in **backend environment only**—never in the frontend, never committed.

---

## Workbook tab inventory (verified count)

| Category | Count | Notes |
| --- | ---: | --- |
| **Portfolio CMS read tabs** | **32** | Included in scheduled cache build |
| **Contact append tab** | **1** | `Contact Messages` — **not** read by CMS cache |
| **Total workbook tabs** | **33** | |

### Required vs optional tabs

| Class | Tabs |
| --- | --- |
| **Required sheet names (CMS)** | All **32** CMS read tabs must exist with **row 1 = column headers** (data rows may be empty). |
| **Optional child usage** | `project_objectives`, `project_key_features`, `project_outcomes`, `project_links` — use only when lists are not inlined on `projects`; otherwise leave empty. |
| **Required data rows (when feature is SHOW)** | e.g. `site_config.header_brand_name` when using `GET /navigation`; `profile_fields.name` when profile section `SHOW`; primary resume when `profile_components.resume` is `SHOW`. |
| **Contact append** | `Contact Messages` required only when `CONTACT_STORAGE_MODE=google_sheets`. |

### Frontend field coverage

All dynamic portfolio fields today map to a tab (Phase 8). Static chrome not in Sheets:

| UI (hardcoded today) | Phase 8 |
| --- | --- |
| Hero eyebrow label “Portfolio” | Remains static React copy (not CMS) |
| Section labels “Profile Overview”, “Beyond Professional Work” | Partially sheet-driven via intros / `nav_label`; major headings remain component-owned |

Everything else in Hero (except composed name), Profile Overview, Journey, Featured Work (non-project), Beyond, Contact (intro, methods, resources, terminal), Archive, and project Quick Overview fields is covered in the inventory below.

---

## Tab index and relationships

```mermaid
flowchart TB
  sections[sections Level 1]
  routes[site_routes]
  hero[hero_content]
  pf[profile_fields]
  pa[profile_activity]
  pm[profile_media]
  pc[profile_components L2]
  sl[social_links]
  pr[personal_resources]
  wi[work_intro]
  ach[achievements]
  por[positions_of_responsibility]
  cert[certifications]
  proj[projects]
  ji[journey_section_intros]
  exp[experience]
  epc[experience_project_contributions]
  ea[experience_achievements]
  edu[education]
  sk[skills]
  bsc[beyond_section_config]
  bph[beyond_philosophy]
  bin[beyond_interests]
  binsp[beyond_inspiration]
  btr[beyond_terminal]
  cc[contact_copy]
  cm[contact_methods]
  sections --> hero
  sections --> pf
  sections --> pa
  sections --> pm
  sections --> pc
  pc --> sl
  sections --> pr
  sections --> routes
  sections --> wi
  sections --> ach
  sections --> por
  sections --> cert
  sections --> proj
  sections --> ji
  sections --> exp
  exp --> epc
  epc --> ea
  exp --> ea
  sections --> edu
  sections --> sk
  sections --> bsc
  sections --> bph
  sections --> bin
  sections --> binsp
  sections --> cc
  sections --> cm
  sections --> btr
  epc --> proj
```

### All tabs — primary keys and column headers

**Legend:** **R** = required column on each data row; **O** = optional. Publication-required columns on `projects` apply only when `visibility_status=SHOW`.

| # | Tab | PK | Column headers (row 1, exact order recommended) |
| ---: | --- | --- | --- |
| 1 | `sections` | `section_id` | `section_id` R, `visibility_status` R, `display_order` R, `nav_label` O, `anchor_id` O |
| 2 | `site_routes` | `route_id` | `route_id` R, `visibility_status` R, `sort_order` R, `label` R, `path` R |
| 3 | `site_config` | `config_key` | `config_key` R, `value` R, `visibility_status` R |
| 4 | `hero_content` | `entry_id` | `entry_id` R, `visibility_status` R, `introduction` O, `hero_tagline_override` O, `explore_cta_label` R, `contact_cta_label` R, `background_image_url` O, `background_image_alt` O†, `background_object_position` O, `sort_order` R |
| 5 | `profile_fields` | `field_key` | `field_key` R, `value` R, `visibility_status` R, `sort_order` R |
| 6 | `profile_activity` | `entry_id` | `entry_id` R, `list_key` R, `title` R, `detail` O, `visibility_status` R, `sort_order` R |
| 7 | `profile_media` | `media_id` | `media_id` R, `visibility_status` R, `image_url` R, `image_alt` R, `object_position` O, `sort_order` R |
| 8 | `profile_components` | `component_id` | `component_id` R, `section_id` R, `component_type` R, `visibility_status` R, `display_order` R, `config_json` O |
| 9 | `social_links` | `id` | `id` R, `platform` R, `label` R, `url` R, `icon` O, `display_surfaces` R, `visibility_status` R, `sort_order` R |
| 10 | `personal_resources` | `id` | `id` R, `title` R, `description` O, `url` R, `category` O, `document_type` R, `is_primary_resume` R, `visibility_status` R, `sort_order` R |
| 11 | `work_intro` | `entry_id` | `entry_id` R, `visibility_status` R, `title` R, `introduction` R, `sort_order` R |
| 12 | `achievements` | `id` | `id` R, `visibility_status` R, `competition_name` R, `rank` O, `description` O, `sort_order` R |
| 13 | `positions_of_responsibility` | `id` | `id` R, `visibility_status` R, `role_title` R, `organization` R, `start_date` R, `end_date` O, `is_present` R, `responsibilities` R, `outcomes` O, `sort_order` R |
| 14 | `certifications` | `id` | `id` R, `visibility_status` R, `name` R, `issuer` R, `issue_date` O, `expiry_date` O, `verification_url` O, `sort_order` R |
| 15 | `projects` | `project_id` | `project_id` R, `visibility_status` R, `title` R, `short_description` R, `categories` R‡, `technologies` R‡, `archive_sort_order` R, `featured` R, `featured_sort_order` O, `summary` O, `year` O, `thumbnail_url` O, `github_url` O, `demo_url` O, `objectives` O, `key_features` O, `outcomes` O, `problem_statement` O |
| 16 | `project_objectives` | `id` | `id` R, `project_id` R, `value` R, `visibility_status` R, `sort_order` R |
| 17 | `project_key_features` | `id` | `id` R, `project_id` R, `value` R, `visibility_status` R, `sort_order` R |
| 18 | `project_outcomes` | `id` | `id` R, `project_id` R, `value` R, `visibility_status` R, `sort_order` R |
| 19 | `project_links` | `id` | `id` R, `project_id` R, `link_kind` R, `url` R, `visibility_status` R, `sort_order` R |
| 20 | `journey_section_intros` | `intro_key` | `intro_key` R, `visibility_status` R, `title` R, `introduction` R, `sort_order` R |
| 21 | `experience` | `id` | `id` R, `visibility_status` R, `organization` R, `role` R, `start_date` R, `end_date` O, `is_present` R, `company_introduction` O, `responsibilities` O, `sort_order` R |
| 22 | `experience_project_contributions` | `id` | `id` R, `experience_id` R, `project_id` R, `responsibilities` R, `visibility_status` R, `sort_order` R |
| 23 | `experience_achievements` | `id` | `id` R, `parent_type` R, `parent_id` R, `text` R, `highlight` O, `visibility_status` R, `sort_order` R |
| 24 | `education` | `id` | `id` R, `visibility_status` R, `institution` R, `degree` R, `start_date` R, `end_date` O, `is_present` R, `cgpa` O, `coursework` O, `additional_details` O, `sort_order` R |
| 25 | `skills` | `id` | `id` R, `visibility_status` R, `name` R, `sort_order` R |
| 26 | `beyond_section_config` | `config_key` | `config_key` R, `visibility_status` R, `image_url` R, `image_alt` R, `sort_order` R |
| 27 | `beyond_philosophy` | `id` | `id` R, `visibility_status` R, `variant` R, `title` O, `body` R, `emphasis` O, `image_url` O, `image_alt` O, `icon` O, `sort_order` R |
| 28 | `beyond_interests` | `interest_id` | `interest_id` R, `visibility_status` R, `title` R, `description` O, `image_url` O, `image_alt` O, `icon` O, `layout_variant` O, `sort_order` R |
| 29 | `beyond_inspiration` | `id` | `id` R, `visibility_status` R, `title` R, `category` O, `attribution` O, `cover_image_url` O, `cover_image_alt` O, `display_cover_url` O, `description` O, `reflection` O, `url` O, `sort_order` R |
| 30 | `beyond_terminal` | `entry_id` | `entry_id` R, `visibility_status` R, `sign_off` R, `command_line` R, `sort_order` R |
| 31 | `contact_copy` | `copy_key` | `copy_key` R, `visibility_status` R, `body` R, `sort_order` R |
| 32 | `contact_methods` | `id` | `id` R, `visibility_status` R, `kind` R, `label` R, `value` R, `sort_order` R |
| — | **`Contact Messages`** | — | `Name` R, `Email` R, `Message` R, `Submitted At` R — **not in CMS read cache** |

† `background_image_alt` required when `background_image_url` is non-empty.  
‡ Required for **publication** when `visibility_status=SHOW`; not required on `HIDE`/`DRAFT` rows.

**Parent relationships:** `sections` → domain tabs; `profile_components` → `social_links`; `experience` → `experience_project_contributions` → `projects.project_id`; `experience` / contributions → `experience_achievements`; optional `projects` → child project tabs.

---

## Tab definitions

### `sections` (Level 1)

Controls portfolio scroll regions and cascade for all child content.

| Column | Required | Notes |
| --- | --- | --- |
| `section_id` | yes | `hero`, `profile`, `journey`, `work`, `beyond`, `contact` |
| `visibility_status` | yes | `SHOW` \| `HIDE` \| `DRAFT` |
| `display_order` | yes | Ascending on `/` (see example—matches live site) |
| `nav_label` | no | Header / in-page nav label override |
| `anchor_id` | no | DOM id; default equals `section_id` (`contact` → `contact`) |

**Example**

| section_id | visibility_status | display_order | nav_label | anchor_id |
| --- | --- | --- | --- | --- |
| hero | SHOW | 1 | Portfolio | hero |
| profile | SHOW | 2 | Profile | profile |
| journey | SHOW | 3 | Journey | journey |
| work | SHOW | 4 | Work | work |
| beyond | SHOW | 5 | Beyond | beyond |
| contact | SHOW | 6 | Contact | contact |

If `journey` is `DRAFT`, `GET /navigation` omits it and `GET /journey` returns **404** (when implemented).

---

### `site_routes` (Level 1 — global routes)

| Column | Required | Notes |
| --- | --- | --- |
| `route_id` | yes | e.g. `projects` |
| `visibility_status` | yes | Gates link to Project Archive |
| `sort_order` | yes | Order in header |
| `label` | yes | Nav label |
| `path` | yes | e.g. `/projects` |

**Example**

| route_id | visibility_status | sort_order | label | path |
| --- | --- | --- | --- | --- |
| projects | SHOW | 10 | Projects | /projects |

---

### `site_config` (Level 1 — required sheet)

| Column | Required | Notes |
| --- | --- | --- |
| `config_key` | yes | e.g. `header_brand_name` |
| `value` | yes | Plain text |
| `visibility_status` | yes | |

**Example**

| config_key | value | visibility_status |
| --- | --- | --- |
| header_brand_name | Harsh Srivastava | SHOW |

---

### `hero_content` (Level 3, section `hero`)

| Column | Required | Notes |
| --- | --- | --- |
| `entry_id` | yes | Stable id |
| `visibility_status` | yes | |
| `introduction` | no | Short hero paragraph |
| `hero_tagline_override` | no | If empty, use `profile_fields.tagline` |
| `explore_cta_label` | yes | e.g. `Explore My Work` |
| `contact_cta_label` | yes | e.g. `Get in Touch` (in-page scroll to `#contact`) |
| `background_image_url` | no | Public URL or `/images/…` |
| `background_image_alt` | yes when URL set | Accessibility |
| `background_object_position` | no | CSS value, e.g. `50% 20%` |
| `sort_order` | yes | |

**Example**

| entry_id | visibility_status | introduction | hero_tagline_override | explore_cta_label | contact_cta_label | background_image_url | background_image_alt | background_object_position | sort_order |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| hero-1 | SHOW | Building thoughtful ML systems and products. | | Explore My Work | Get in Touch | /images/IMG_20260228_140641.jpg | Harsh Srivastava, environmental portrait | 50% 30% | 1 |

**API (Phase 8 — approved, not implemented yet):** `GET /hero` → matches frontend `HeroContent` + image config ([`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md)).

---

### `profile_fields` (Level 3, section `profile`)

Canonical identity and Profile Overview copy. One row per `field_key`.

| Column | Required | Notes |
| --- | --- | --- |
| `field_key` | yes | Registry below |
| `value` | yes | Text; lists use comma-separated values where noted |
| `visibility_status` | yes | |
| `sort_order` | yes | Tie-break only |

**Allowed `field_key` values**

| field_key | Maps to UI |
| --- | --- |
| `name` | Profile identity name; **canonical site name** |
| `tagline` | Profile identity tagline |
| `location` | Profile identity location |
| `specialisations` | Comma-separated → badges |
| `headline` | Professional introduction headline |
| `introduction` | Short intro paragraph |
| `profile_content` | Unified Profile body copy (plain text; paragraphs separated by blank lines) |

**Example**

| field_key | value | visibility_status | sort_order |
| --- | --- | --- | --- |
| name | Harsh Srivastava | SHOW | 1 |
| tagline | ML engineer · builder | SHOW | 2 |
| location | India | SHOW | 3 |
| specialisations | Machine Learning, Full-stack | SHOW | 4 |
| headline | … | SHOW | 5 |
| introduction | … | SHOW | 6 |
| profile_content | … | SHOW | 7 |

---

### `profile_activity` (Level 3, section `profile`)

| Column | Required | Notes |
| --- | --- | --- |
| `entry_id` | yes | |
| `list_key` | yes | `currently_working_on` \| `upcoming_projects` |
| `title` | yes | |
| `detail` | no | |
| `visibility_status` | yes | |
| `sort_order` | yes | |

**Example**

| entry_id | list_key | title | detail | visibility_status | sort_order |
| --- | --- | --- | --- | --- | --- |
| act-1 | currently_working_on | Portfolio CMS | Phase 8 integration | SHOW | 1 |

---

### `profile_media` (Level 3, section `profile`)

| Column | Required | Notes |
| --- | --- | --- |
| `media_id` | yes | `portrait` \| `logo` |
| `visibility_status` | yes | |
| `image_url` | yes | Public or `/images/…` |
| `image_alt` | yes | |
| `object_position` | no | Portrait only; CSS `object-position` |
| `sort_order` | yes | |

**Example**

| media_id | visibility_status | image_url | image_alt | object_position | sort_order |
| --- | --- | --- | --- | --- | --- |
| portrait | SHOW | /images/PXL_20260228_084017159.PORTRAIT.jpg | Profile portrait | 50% 15% | 1 |
| logo | HIDE | /images/logo.svg | Personal logo | | 2 |

---

### `profile_components` (Level 2, section `profile`)

| Column | Required | Notes |
| --- | --- | --- |
| `component_id` | yes | `resume`, `social_links`, `availability`, `contact_cta` |
| `section_id` | yes | `profile` |
| `component_type` | yes | `ResumeButton`, `SocialLinks`, `AvailabilityIndicator`, `ContactCta` |
| `visibility_status` | yes | |
| `display_order` | yes | |
| `config_json` | no | See per-component |

**`config_json` shapes**

| component_id | config_json |
| --- | --- |
| `resume` | `{"label":"Download Resume"}` — `file_url` from primary `personal_resources` row |
| `social_links` | `{}` — items from `social_links` tab |
| `availability` | `{"status":"…","detail":"…"}` — `status` required when component `SHOW` |
| `contact_cta` | `{"label":"Get in Touch","href":"#contact"}` |

**Example**

| component_id | section_id | component_type | visibility_status | display_order | config_json |
| --- | --- | --- | --- | --- | --- |
| availability | profile | AvailabilityIndicator | SHOW | 1 | {"status":"Open to collaborations","detail":"Remote-friendly"} |
| social_links | profile | SocialLinks | SHOW | 2 | {} |
| resume | profile | ResumeButton | SHOW | 3 | {"label":"Download Resume"} |
| contact_cta | profile | ContactCta | SHOW | 4 | {"label":"Get in Touch","href":"#contact"} |

**API:** `GET /profile` (implemented) returns `components` only. `GET /profile/overview` (Phase 8 — approved) serves fields from this tab group ([`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md)).

---

### `social_links` (Level 3 — canonical)

Parent gate: `profile_components` row `social_links` must be `SHOW` **and** section `profile` or `contact` (per surface) must be `SHOW` for that surface.

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `platform` | yes | `linkedin`, `github`, `kaggle`, `huggingface`, … |
| `label` | yes | |
| `url` | yes | HTTPS |
| `icon` | no | Lucide icon name override |
| `display_surfaces` | yes | Comma-separated: `profile`, `contact` (one or both) |
| `visibility_status` | yes | |
| `sort_order` | yes | |

**Mapper**

- Surface `profile` + gates → `ProfileResponse.components.social_links.items`
- Surface `contact` + section `contact` → `BeyondResponse.social_links`

**Example**

| id | platform | label | url | icon | display_surfaces | visibility_status | sort_order |
| --- | --- | --- | --- | --- | --- | --- | --- |
| social-li | linkedin | LinkedIn | https://www.linkedin.com/in/example | | profile,contact | SHOW | 1 |

---

### `personal_resources` (Level 3 — resumes & documents)

Parent gate: section `contact` `SHOW` for Contact **Resume Library**; `profile_components.resume` `SHOW` for primary CTA.

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `title` | yes | |
| `description` | no | |
| `url` | yes | PDF or file URL (`/files/…` or HTTPS) |
| `category` | no | e.g. `ML`, `General` |
| `document_type` | yes | `resume`, `cover_letter`, `other` |
| `is_primary_resume` | yes | `TRUE` on **at most one** published resume; drives `components.resume.file_url` |
| `visibility_status` | yes | |
| `sort_order` | yes | Resume library order |

**Validation:** Exactly zero or one `SHOW` row with `is_primary_resume=TRUE` and `document_type=resume`. If component `resume` is `SHOW`, one primary resume is required.

**Example**

| id | title | description | url | category | document_type | is_primary_resume | visibility_status | sort_order |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| res-main | Resume (PDF) | Full CV | /files/resume.pdf | General | resume | TRUE | SHOW | 1 |
| res-ml | ML-focused CV | | /files/resume-ml.pdf | ML | resume | FALSE | SHOW | 2 |

---

### `work_intro` (Level 3, section `work`)

| Column | Required | Notes |
| --- | --- | --- |
| `entry_id` | yes | |
| `visibility_status` | yes | |
| `title` | yes | Section heading |
| `introduction` | yes | Editorial intro |
| `sort_order` | yes | |

**Example**

| entry_id | visibility_status | title | introduction | sort_order |
| --- | --- | --- | --- | --- |
| work-intro-1 | SHOW | Featured Work & Impact | Selected projects, competitions, and leadership. | 1 |

---

### `achievements` (Level 3, section `work`)

Maps to frontend `Achievement` (Featured Work timeline).

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `visibility_status` | yes | |
| `competition_name` | yes | |
| `rank` | no | e.g. `First Place` |
| `description` | no | |
| `sort_order` | yes | |

**Example**

| id | visibility_status | competition_name | rank | description | sort_order |
| --- | --- | --- | --- | --- | --- |
| ach-1 | SHOW | Example Hackathon | Winner | Built … | 1 |

---

### `positions_of_responsibility` (Level 3, section `work`)

Maps to frontend `PositionOfResponsibility`.

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `visibility_status` | yes | |
| `role_title` | yes | |
| `organization` | yes | |
| `start_date` | yes | `YYYY-MM-DD` |
| `end_date` | no | Empty if current |
| `is_present` | yes | `TRUE` if current |
| `responsibilities` | yes | Comma-separated bullets |
| `outcomes` | no | Single outcome line |
| `sort_order` | yes | |

**Example**

| id | visibility_status | role_title | organization | start_date | end_date | is_present | responsibilities | outcomes | sort_order |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| por-1 | SHOW | Lead | Tech Society | 2024-01-01 | | TRUE | Organized events, Mentored juniors | Grew membership 40% | 1 |

---

### `certifications` (Level 3, section `work`)

Maps to frontend `Certification` (Featured Work column—not Journey UI).

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `visibility_status` | yes | |
| `name` | yes | |
| `issuer` | yes | |
| `issue_date` | no | |
| `expiry_date` | no | |
| `verification_url` | no | |
| `sort_order` | yes | |

---

### `projects` (Level 3 — **single source**)

One row per project for **Featured Work** and **Project Archive**.

| Column | Required | Notes |
| --- | --- | --- |
| `project_id` | yes | Stable API key |
| `visibility_status` | yes | |
| `title` | yes | |
| `short_description` | yes | Quick Overview — short summary |
| `categories` | yes (publication) | Comma-separated; ≥1 when `SHOW` |
| `technologies` | yes (publication) | Comma-separated; ≥1 when `SHOW` |
| `archive_sort_order` | yes | Archive list order |
| `featured` | yes | `TRUE` / `FALSE` |
| `featured_sort_order` | when featured | Featured strip order |
| `summary` | no | API `overview` |
| `year` | no | Metadata (UI optional) |
| `thumbnail_url` | no | Optional API/UI metadata; **not** required for publication |
| `github_url` | no | Or `project_links` |
| `demo_url` | no | Or `project_links` |
| `objectives` | no | Comma-separated or use child tab |
| `key_features` | no | Comma-separated or child tab |
| `outcomes` | no | Comma-separated or child tab |
| `problem_statement` | no | Optional API field; **not** required for publication; Quick Overview UI omits today |

**Publication (backend):** `SHOW` + required fields; invalid rows excluded and logged ([`projects_service.py`](../backend/services/projects_service.py)).

**Example**

| project_id | visibility_status | title | short_description | categories | technologies | archive_sort_order | featured | featured_sort_order | summary |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| hrs-ml-01 | SHOW | Example Project | Short blurb | ML,Web | Python,React | 20 | TRUE | 1 | Longer overview… |

#### Optional child tabs (Level 3, parent `project_id`)

Use when lists are long; mapper merges into `ProjectPublic` arrays. Each row: `visibility_status`, `sort_order`, `value` or typed columns.

| Tab | Columns |
| --- | --- |
| `project_objectives` | `id`, `project_id`, `value`, `visibility_status`, `sort_order` |
| `project_key_features` | `id`, `project_id`, `value`, `visibility_status`, `sort_order` |
| `project_outcomes` | `id`, `project_id`, `value`, `visibility_status`, `sort_order` |
| `project_links` | `id`, `project_id`, `link_kind` (`github` \| `demo`), `url`, `visibility_status`, `sort_order` |

Child rows inherit project visibility: unpublished `project_id` → children omitted.

---

### `journey_section_intros` (Level 3, section `journey`)

| Column | Required | Notes |
| --- | --- | --- |
| `intro_key` | yes | `professional` \| `academic` \| `technical` |
| `visibility_status` | yes | |
| `title` | yes | |
| `introduction` | yes | |
| `sort_order` | yes | |

---

### `experience` (Level 3, section `journey`)

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `visibility_status` | yes | |
| `organization` | yes | |
| `role` | yes | |
| `start_date` | yes | |
| `end_date` | no | |
| `is_present` | yes | |
| `company_introduction` | no | |
| `responsibilities` | no | Company-level CSV when no per-project breakdown |
| `sort_order` | yes | |

Per-project breakdown: use `experience_project_contributions` (+ achievements). `associatedProjectIds` in API are **derived** from contribution rows.

---

### `experience_project_contributions` (Level 3)

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `experience_id` | yes | FK → `experience.id` |
| `project_id` | yes | FK → published `projects.project_id` |
| `responsibilities` | yes | Comma-separated |
| `visibility_status` | yes | |
| `sort_order` | yes | |

---

### `experience_achievements` (Level 3)

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `parent_type` | yes | `experience` \| `experience_project` |
| `parent_id` | yes | `experience.id` or contribution `id` |
| `text` | yes | |
| `highlight` | no | Metric emphasis |
| `visibility_status` | yes | |
| `sort_order` | yes | |

---

### `education` (Level 3, section `journey`)

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `visibility_status` | yes | |
| `institution` | yes | |
| `degree` | yes | |
| `start_date` | yes | |
| `end_date` | no | |
| `is_present` | yes | |
| `cgpa` | no | |
| `coursework` | no | Comma-separated |
| `additional_details` | no | |
| `sort_order` | yes | |

---

### `skill_categories` (Level 3, section `journey`)

Five category headings for the Skills & Expertise panel (titles are CMS-editable; ids are stable).

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | e.g. `cat-programming` |
| `visibility_status` | yes | |
| `title` | yes | Column heading |
| `sort_order` | yes | Left-to-right / tab order |

---

### `skills` (Level 3, section `journey`)

Skill tags assigned to a `skill_categories.id`.

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `visibility_status` | yes | |
| `category_id` | yes | Must match a visible `skill_categories.id` |
| `name` | yes | |
| `sort_order` | yes | Order within category |

---

### `beyond_section_config` (Level 3, section `beyond`)

| Column | Required | Notes |
| --- | --- | --- |
| `config_key` | yes | `experience_background_image` |
| `visibility_status` | yes | |
| `image_url` | yes | Section backdrop |
| `image_alt` | yes | Decorative may be empty string |
| `sort_order` | yes | |

Replaces env-only `VITE_BEYOND_EXPERIENCE_IMAGE_SRC` when cache is live.

---

### `beyond_philosophy` (Level 3)

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `visibility_status` | yes | |
| `variant` | yes | `quote` \| `principle` |
| `title` | no | Retained in Sheets; not published |
| `body` | yes | **Plain text only (v1)**: no Markdown |
| `emphasis` | no | Comma-separated phrases |
| `image_url` | no | Retained in Sheets; quote and principle images are not displayed |
| `image_alt` | no | Retained in Sheets; not published |
| `icon` | no | Retained in Sheets; not published |
| `sort_order` | yes | |

→ `BeyondResponse.philosophy` (`backend/schemas/beyond.py`). The site shows a single quote: the `SHOW` row with `variant=quote` and the lowest `sort_order`. `principle` rows stay in the sheet and are omitted from the API, snapshot, and Beyond section.

---

### `beyond_interests` (Level 3)

| Column | Required | Notes |
| --- | --- | --- |
| `interest_id` | yes | |
| `visibility_status` | yes | |
| `title` | yes | Name shown under the icon |
| `description` | no | Not displayed |
| `image_url` | no | Not displayed |
| `image_alt` | no | Not displayed |
| `icon` | no | Lucide name (see below) |
| `layout_variant` | no | Not used by the dock. Blank or `default` \| `wide` \| `tall` \| `feature`; other values skip the row |
| `sort_order` | yes | |

Supported `icon` names: `aperture`, `bike`, `book`, `book-open`, `bot`, `brain`, `brush`, `camera`, `chef-hat`, `chess-knight`, `clapperboard`, `code`, `coffee`, `compass`, `cpu`, `drama`, `dumbbell`, `feather`, `film`, `flask-conical`, `footprints`, `gamepad-2`, `globe`, `goal`, `graduation-cap`, `guitar`, `hand-heart`, `headphones`, `languages`, `leaf`, `lightbulb`, `mic`, `mountain`, `music`, `newspaper`, `palette`, `paw-print`, `pen-line`, `piano`, `plane`, `podcast`, `puzzle`, `rocket`, `sigma`, `sparkles`, `star`, `telescope`, `tent`, `terminal`, `trending-up`, `trophy`, `tv`, `waves`. If the value is blank or unrecognised, the site infers an icon from the title and otherwise uses `compass`. Keep every column header in the sheet even when cells are blank.

---

### `beyond_inspiration` (Level 3)

Each `SHOW` row is one book in the Beyond dock, in ascending `sort_order`.

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | Duplicate ids are skipped |
| `visibility_status` | yes | `SHOW` \| `HIDE` \| `DRAFT` |
| `title` | yes | Shown under the book icon. Blank titles are skipped |
| `category` | no | Not displayed |
| `attribution` | no | Author, shown under the title |
| `cover_image_url` | no | Not displayed |
| `cover_image_alt` | no | Not displayed |
| `display_cover_url` | no | Not displayed |
| `description` | no | Not displayed |
| `reflection` | no | Not displayed |
| `url` | no | Absolute `http(s)` link opened in a new tab. Other values are ignored; rows without a link are not clickable |
| `sort_order` | yes | |

Keep every column header in the sheet even when cells are blank.

---

### `beyond_terminal` (Level 3, section `contact`)

Terminal block at bottom of Contact section (still gated by section `contact`).

| Column | Required | Notes |
| --- | --- | --- |
| `entry_id` | yes | |
| `visibility_status` | yes | |
| `sign_off` | yes | |
| `command_line` | yes | Decorative terminal line |
| `sort_order` | yes | |

→ `BeyondResponse.terminal_closing`.

---

### `contact_copy` (Level 3, section `contact`)

The worksheet remains in the CMS workbook so existing sheet data is preserved. The Contact UI no longer displays a section intro, so this tab is not mapped into `GET /beyond` or the public snapshot.

| Column | Required | Notes |
| --- | --- | --- |
| `copy_key` | yes | `section_intro` |
| `visibility_status` | yes | |
| `body` | yes | **Plain text only (v1)** — retained sheet copy; not served on the Contact API |
| `sort_order` | yes | |

---

### `contact_methods` (Level 3, section `contact`)

→ `BeyondResponse.contact.methods`. Legacy `contact.email` is **deprecated** in favour of a row with `kind=email`.

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `kind` | yes | `email`, `phone`, `whatsapp`, `url`, `link` |
| `label` | yes | |
| `value` | yes | Raw value (mapper builds `mailto:`, `tel:`, etc.) |
| `visibility_status` | yes | |
| `sort_order` | yes | |

---

### `Contact Messages` (not portfolio CMS)

Append-only; written by `POST /contact/messages` when `CONTACT_STORAGE_MODE=google_sheets`.

| Column | Required | Notes |
| --- | --- | --- |
| Name | yes | |
| Email | yes | |
| Message | yes | |
| Submitted At | yes | UTC, written by backend |

---

## Image inventory (Sheets-backed when Phase 8 is live)

| Surface | Sheet location | Fields |
| --- | --- | --- |
| Hero background | `hero_content` | `background_image_url`, `background_image_alt`, `background_object_position` |
| Profile portrait | `profile_media` (`portrait`) | `image_url`, `image_alt`, `object_position` |
| Profile logo | `profile_media` (`logo`) | `image_url`, `image_alt` |
| Beyond section backdrop | `beyond_section_config` | `image_url`, `image_alt` |
| Philosophy (not displayed) | `beyond_philosophy` | `image_url`, `image_alt` |
| Interests (not displayed) | `beyond_interests` | `image_url`, `image_alt` |
| Reading / inspiration (not displayed) | `beyond_inspiration` | `cover_image_url`, `cover_image_alt`, `display_cover_url` |
| Project thumbnail | `projects` | `thumbnail_url` (optional metadata) |
| Resumes / PDFs | `personal_resources` | `url` (not an image cell) |

Until Phase 8 is live, the frontend may still read some paths from Vite env vars; migration replaces env with cache URLs row-for-row.

---

## Component type registry

| Sheet `component_type` | React usage |
| --- | --- |
| `ResumeButton` | `ConnectionStrip` (optional), primary resume CTA from API |
| `SocialLinks` | `ConnectionStrip`, Contact “Find Me Online” (via surfaces) |
| `AvailabilityIndicator` | Contact section (from `GET /profile`) |
| `ContactCta` | `ConnectionStrip` (optional) |
| `ProjectCard` | `FeaturedProjectCard` |
| `AchievementCard` | `AchievementEntry` |
| `TimelineItem` | Journey / Featured timelines |
| `TechnologyTag` | `SkillTag`, archive filter chips (derived) |
| Philosophy / interest / inspiration rows | Fixed Beyond subcomponents |

---

## Validation rules (backend, Phase 8)

1. `visibility_status` ∈ {`SHOW`, `HIDE`, `DRAFT`}.
2. Unique ids per tab.
3. HTTPS or site-relative URLs where required; empty URLs → row skipped for link surfaces.
4. Dates parse as `YYYY-MM-DD`.
5. `featured=TRUE` → recommend `featured_sort_order` set (warning if missing).
6. At most one `SHOW` primary resume (`is_primary_resume=TRUE`, `document_type=resume`).
7. Unknown `component_type` → skip row, log warning.
8. **Cascade** section → component → entry before building cache slices.
9. `project_id` references in journey contributions must resolve to **published** projects or row skipped with log.
10. `display_surfaces` must include only `profile` and/or `contact`.

Invalid row: skip, log safely; do not alone fail entire refresh unless configured critical tab is empty.

---

## Security

| Credential | Purpose | Access |
| --- | --- | --- |
| **CMS service account** | Scheduled read / cache build | **Viewer** on tabs **1–32** (CMS read inventory) |
| **Contact service account** | `POST /contact/messages` append | **Editor** on **`Contact Messages`** only |

- Same `GOOGLE_SPREADSHEET_ID` may host both tab groups; **accounts must not be shared** between read and write roles.
- Store JSON key paths or secret payloads in backend env (`GOOGLE_SERVICE_ACCOUNT_*`, `CONTACT_*`) — **never** frontend, never git.

---

## Phase 8.1 closure

All seven architectural decisions from the readiness audit are **approved and reflected** in this document and [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md). **No unresolved schema decisions** remain for Phase 8.2 workbook creation.

---

## Not in repo

Live spreadsheet URL, production credentials, or populated production rows.