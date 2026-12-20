# Website Structure

**Status:** Implemented in code (v0 snapshots + fixtures). Live Google Sheets refresh is **Phase 8**.

## Primary routes

| Route | Component | Purpose |
| --- | --- | --- |
| `/` | `PortfolioPage` | Scrolling portfolio (six sections) |
| `/projects` | `ProjectArchivePage` | Project explorer + Quick Overview |

No `/projects/:id` route. Full project context on Archive is the **text-only Quick Overview** (eight approved field groups).

Shared `Modal` / `ProjectDetailPanel` exist for potential reuse but are **not** mounted on the Archive page.

---

## Page 1: Portfolio (`/`)

Sections in **this order**:

| Order | Anchor | Section |
| --- | --- | --- |
| 1 | `#hero` | Landing / Hero |
| 2 | `#profile` | Profile Overview |
| 3 | `#journey` | Professional & Academic Journey |
| 4 | `#work` | Featured Work & Impact |
| 5 | `#beyond` | Beyond Professional Work (philosophy, reading, interests) |
| 6 | `#contact` | Contact & Connection (form, direct/social links from Beyond API, availability from Profile API, terminal closing) |

### Featured Work

- Horizontal featured project cards from **`GET /api/v1/projects?featured=true`** (backend `featured_sort_order`).
- Achievements, positions, certifications from frontend fixtures until work API exists.
- **View More** → `/projects`.

### Journey

- Timeline content from fixtures.
- **Associated project previews** resolve against **`GET /api/v1/projects`** published items only.
- Links → `/projects?project=<project_id>`.

### Beyond

- **`GET /api/v1/beyond`** snapshot (with fixture placeholder on load/error).

### Contact & Connection

- Section id **`contact`** (`ContactPortfolioSection`).
- Contact form → **`POST /api/v1/contact/messages`**.
- Direct contact methods, “Find me online” social links, resume library → **`GET /api/v1/beyond`** (`contact`, `social_links`, `personal_resources`).
- Professional availability → **`GET /api/v1/profile`** (`components.availability`), shared with profile snapshot / future Sheets cache.
- Hero **Get in Touch** and header **Contact** smooth-scroll to `#contact`.

---

## Page 2: Project Archive (`/projects`)

### Desktop (≥768px)

- **35% / 65%** layout: Project Explorer | Quick Overview.
- Inline filter panel (technologies OR, categories OR, AND across groups).
- Independent vertical scrolling per panel.
- URL selection: `?project=<project_id>`.

### Mobile (&lt;768px)

- **Projects** / **Overview** tabs.
- Full-width filter overlay beneath tabs.
- Selecting a project switches to Overview and updates URL.

### Quick Overview

Eight approved groups (title, short summary, overview, objectives, tech stack, key features, outcomes, links). Text-only—no thumbnails.

---

## Header navigation (implemented)

| Label | Target |
| --- | --- |
| Portfolio | `/` |
| Profile | `/#profile` |
| Journey | `/#journey` |
| Work | `/#work` |
| Beyond | `/#beyond` |
| Contact | `/#contact` |
| Projects | `/projects` |

Fixed header; `scroll-padding-top` / `scroll-margin-top` for anchors. Hash navigation from `/projects` scrolls after route change (`useScrollToHashOnNavigate`).

Theme toggle: light (default) / dark, persisted in `localStorage`.

---

## Cross-references

- API: [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md)
- Sheets: [`GOOGLE_SHEETS_SCHEMA.md`](./GOOGLE_SHEETS_SCHEMA.md)
- Frontend: [`FRONTEND_ARCHITECTURE.md`](./FRONTEND_ARCHITECTURE.md)