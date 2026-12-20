# Google Sheets Schema

**Status:** Planned. No live spreadsheet or integration in repo.

## Architecture: Option A

- **React** implements fixed component types (`ProjectCard`, `AchievementCard`, …).
- **Sheets** supply content, `visibility_status`, ordering, featured flags, and allowed `config` fields.
- **No** generic HTML/layout engine driven by sheet strings.
- **New component type** → new React component + schema doc update.

## Visibility model

### Shared column: `visibility_status`

Validated dropdown on every visibility-controlled row:

| Value | Meaning | Public API |
| --- | --- | --- |
| `SHOW` | Eligible for publication | Included after parent rules |
| `HIDE` | Intentionally off site | **Excluded** |
| `DRAFT` | Work in progress | **Excluded** |

Backend **must** filter; frontend should never receive `HIDE` / `DRAFT` entries.

### Three levels

```mermaid
flowchart TD
  S[Level 1 Section]
  C[Level 2 Component]
  E[Level 3 Entry]
  S --> C
  S --> E
  C --> E
```

| Level | Controls | Examples |
| --- | --- | --- |
| **1 — Section** | Whole Portfolio regions | `profile`, `work`, `journey`, `beyond` |
| **2 — Component** | Blocks inside a section | `resume`, `social_links`, `availability` |
| **3 — Entry** | Rows in lists | projects, achievements, experience |

**Cascade rule:** If Level 1 section is not `SHOW`, no content from that section is rendered or returned—including Level 2 and 3 rows with `SHOW`.

Level 2 not `SHOW` → that component block omitted; entries under it (if any) omitted regardless of entry status.

### Publication synonyms

Legacy docs used `active` / `featured` booleans. **Final model:** `visibility_status` for publish gate; `featured` remains a **separate boolean** on projects only.

---

## Workbook conventions

- One workbook; `GOOGLE_SPREADSHEET_ID` in backend env.
- Row 1 = exact column headers (case-sensitive).
- Stable string ids: `section_id`, `component_id`, `project_id`, etc.
- `sort_order` / `archive_sort_order` / `featured_sort_order` integers, ascending.
- Optional `config_json` column (valid JSON string) for component-specific options—keep small; no free-form HTML.

---

## Tab: `sections` (Level 1)

| Column | Required | Notes |
| --- | --- | --- |
| `section_id` | yes | `hero`, `profile`, `work`, `journey`, `beyond` |
| `visibility_status` | yes | SHOW \| HIDE \| DRAFT |
| `display_order` | yes | Portfolio scroll order |
| `nav_label` | no | Override nav text |

Example:

| section_id | visibility_status | display_order | nav_label |
| --- | --- | --- | --- |
| hero | SHOW | 1 | Home |
| profile | SHOW | 2 | Profile |
| work | SHOW | 3 | Work |
| journey | DRAFT | 4 | Journey |
| beyond | SHOW | 5 | Beyond |

If `journey` is DRAFT, `/navigation` omits Journey; `GET /journey` returns 404 (per API doc).

---

## Tab: `hero_content` (Level 3 entries, section `hero`)

Typically one primary row; multiple rows allowed with `sort_order` if design needs.

| Column | Required |
| --- | --- |
| `entry_id` | yes |
| `visibility_status` | yes |
| `name` | yes |
| `tagline` | no |
| `introduction` | no |
| `background_image_url` | no |
| `sort_order` | yes |

---

## Tab: `profile_components` (Level 2)

| Column | Required | Notes |
| --- | --- | --- |
| `component_id` | yes | Stable key, e.g. `resume`, `social_links`, `contact_cta`, `availability` |
| `section_id` | yes | Must be `profile` |
| `component_type` | yes | Maps to React: `ResumeButton`, `SocialLinks`, `AvailabilityIndicator`, … |
| `visibility_status` | yes | |
| `display_order` | yes | |
| `config_json` | no | e.g. resume `label`; contact CTA `label` + `href` (`#contact` for in-page scroll) |

**`availability` (Level 2):** `config_json` holds `status` (required) and optional `detail`.

Profile **field copy** (summary, specialisation, …) can live on tab `profile_fields` (Level 3):

| Column | Required |
| --- | --- |
| `field_key` | yes |
| `value` | yes |
| `visibility_status` | yes |
| `sort_order` | yes |

---

## Tab: `social_links` (Level 3, parent component `social_links`)

| Column | Required |
| --- | --- |
| `id` | yes |
| `component_id` | yes | `social_links` |
| `platform` | yes | Drives icon mapping, e.g. `linkedin`, `github`, `kaggle`, `huggingface` |
| `label`, `url` | yes |
| `icon` | no | Lucide name |
| `visibility_status` | yes |
| `sort_order` | yes |

Parent `social_links` Level 2 must be `SHOW` and section `profile` `SHOW`.

---

## Tab: `projects` (Level 3) — **single source**

One row per project for **Featured Work** and **Project Archive**.

| Column | Required | Notes |
| --- | --- | --- |
| `project_id` | yes | Stable id (API key) |
| `visibility_status` | yes | `SHOW` \| `HIDE` \| `DRAFT` |
| `title` | yes | Non-empty for publication |
| `short_description` | yes | Quick Overview short summary |
| `categories` | yes (publication) | Comma-separated; **at least one** category required for Archive |
| `technologies` | yes (publication) | Comma-separated; **at least one** technology required for Archive |
| `archive_sort_order` | yes | Archive list order (ascending) |
| `featured` | yes | TRUE/FALSE |
| `featured_sort_order` | when `featured=TRUE` | Featured strip order (ascending) |
| `summary` | no | Maps to API `overview` (Quick Overview) |
| `year` | no | Metadata |
| `thumbnail_url` | no | Legacy metadata (not Archive Quick Overview) |
| `github_url` / `demo_url` | no | Or derived from `project_links` child rows |
| `objectives` | no | List or child tab `project_objectives` → API `objectives[]` |
| `key_features` | no | Implementation highlights → API `key_features[]` |
| `outcomes` | no | Impact lines → API `outcomes[]` (may join `project_metrics` in Phase 8) |

**Publication rules (backend validation):**

- Only `SHOW` rows with all required fields above appear in `GET /api/v1/projects`.
- `HIDE` / `DRAFT` never appear in public API responses.
- Invalid `SHOW` rows are excluded and logged (fix in Sheets).

**Rules:**

- `SHOW` → eligible for Archive (when section `work` / archive page applies).
- `SHOW` + `featured=TRUE` → Featured horizontal strip (section `work` must be `SHOW`).
- `HIDE` / `DRAFT` → nowhere on site.
- **No separate worksheets** for Archive filters, technologies, or categories—filter chips are derived client-side from published project records.

**API field mapping (Sheets → `ProjectPublic`):**

| Sheets / source | API field |
| --- | --- |
| `short_description` | `short_description` |
| `summary` | `overview` |
| `categories` (split) | `categories` |
| `technologies` (split) | `technologies` |
| `project_links` (`github`) | `github_url` |
| `project_links` (`demo`) | `demo_url` |

### Tab: `project_details` (optional 1:1 extension)

Long text—joined on `project_id`: `problem_statement`, `approach`, `architecture`, `workflow`, `implementation_notes`, etc. (`problem_statement` exposed as optional legacy API field).

### Tabs: `project_objectives`, `project_metrics`, `project_links`, `project_screenshots`, `project_code_snippets`

Child rows keyed by `project_id`; each row has `visibility_status` + `sort_order`. Phase 8 mapper joins objectives, outcomes/metrics, and links into `ProjectPublic`.

---

## Tab: `achievements` (Level 3, section `work`)

| Column | Required |
| --- | --- |
| `id` | yes |
| `visibility_status` | yes |
| `title` | yes |
| `subtitle`, `description` | no |
| `metric_label`, `metric_value` | no |
| `year` | no |
| `sort_order` | yes |

---

## Tabs: journey domain (Level 3, section `journey`)

| Tab | Row id column |
| --- | --- |
| `experience` | `id` |
| `education` | `id` |
| `skill_categories` | `id` + `skills` comma-separated |
| `certifications` | `id` |
| `leadership` | `id` |

Each row: `visibility_status`, `sort_order`, plus domain columns (dates, org, etc.).

---

## Tab: `Contact Messages` (submission log — not portfolio content)

Append-only rows from the public contact form. **Not** part of visibility/publish cache for the portfolio page.

| Column | Required | Notes |
| --- | --- | --- |
| Name | yes | |
| Email | yes | |
| Message | yes | |
| Submitted At | yes | UTC timestamp written by backend |

---

## Tab: `beyond_entries` (Level 3, section `beyond`)

| Column | Required | Notes |
| --- | --- | --- |
| `id` | yes | |
| `visibility_status` | yes | |
| `content_type` | yes | Must match allowed renderer types |
| `title` | no | |
| `body` | yes | Plain text or Markdown source |
| `body_format` | yes | `plain` \| `markdown` — **proposed default:** optional Markdown for long-form entries (awaiting approval) |
| `sort_order` | yes | |
| `config_json` | no | Terminal block options |

---

## Component type registry (sheet → React)

Document new types here when added.

| `component_type` / `content_type` | React component |
| --- | --- |
| `ProjectCard` | `ProjectCard` |
| `AchievementCard` | `AchievementCard` |
| `TimelineItem` | `TimelineItem` |
| `TechnologyTag` | `TechnologyTag` |
| `ResumeButton` | `ResumeButton` |
| `SocialLink` | via `SocialLinks` list |
| `MetricDisplay` | `MetricDisplay` |
| `terminal` | `TerminalWindow` |

---

## Validation rules (backend, planned)

1. `visibility_status` ∈ {`SHOW`, `HIDE`, `DRAFT`} or row rejected/skipped.
2. Unique ids per tab.
3. URLs valid where required.
4. Dates parseable.
5. `featured=TRUE` requires `featured_sort_order` when enforced.
6. Unknown `component_type` / `content_type` → skip row, log warning.
7. **Cascade** section → component → entry before building responses.

Invalid row handling (**confirmed**): skip invalid individual records, **log** safely; do not publish unvalidated rows. A failed full refresh must not replace the last-known-good cache ([`BACKEND_ARCHITECTURE.md`](./BACKEND_ARCHITECTURE.md)).

---

## Security

Service account **Viewer** on workbook only.

**Proposed credentials (awaiting approval):** environment variable or host secret configuration (e.g. JSON string or path) on Render locally via `.env`—**never** committed; **never** exposed to frontend.

---

## Example: project row

| project_id | visibility_status | featured | title | archive_sort_order | featured_sort_order |
| --- | --- | --- | --- | --- | --- |
| hrs-ml-01 | SHOW | TRUE | Example Project | 20 | 1 |
| hrs-ml-01 | — | — | (same row supplies both surfaces) | — | — |

No second row for featured.

---

## Not in repo

Sample spreadsheet link, mock content rows, or credentials.