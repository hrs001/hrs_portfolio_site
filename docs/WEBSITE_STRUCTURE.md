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
| 5 | `#beyond` | Beyond Professional Work (quote and a dock of interests and reading) |
| 6 | `#contact` | Contact & Connection (form, direct/social links and resume library from Beyond API, terminal closing) |

### Featured Work

- Horizontal featured project cards from **`GET /api/v1/projects?featured=true`** (backend `featured_sort_order`).
- Achievements, positions, certifications from frontend fixtures until work API exists.
- **View More** → `/projects`.

### Journey

- Timeline content from fixtures.
- **Associated project previews** resolve against **`GET /api/v1/projects`** published items only.
- Links → `/projects?project=<project_id>`.

### Beyond

- Content comes from the published CMS snapshot (`content.beyond`, same shape as **`GET /api/v1/beyond`**).
- The section keeps the **Beyond** eyebrow and **Beyond Professional Work** heading.
- One quote (first visible `quote` entry) sits above the dock, with a left accent line and the Hero dark-theme gradient. Quote images are not shown.
- Interests and reading share one floating dock (`BeyondDock`) with dedicated **Interests** and **Reading & Inspiration** areas and vertical side labels.
- Interests stay on the left and Reading & Inspiration on the right at every width, with a vertical divider and vertically rotated labels. The Reading label is two lines: **Reading &** / **Inspiration**.
- On small screens the Dock scrolls horizontally inside its container so every interest and book stays in a single row.
- Interests show a monochrome icon and name only.
- Reading items show the same book icon, with title and author (`attribution`) underneath. Clicking opens the item's URL in a new tab.
- The dock expands as interests or books are added. Desktop items wrap within the content width; mobile keeps a single horizontal row.

### Contact & Connection

- Section id **`contact`** (`ContactPortfolioSection`).
- Contact form → **`POST /api/v1/contact/messages`**.
- Direct contact methods, “Find me online” social links, resume library → **`GET /api/v1/beyond`** (`contact`, `social_links`, `personal_resources`).
- Professional availability remains on **`GET /api/v1/profile`** (`components.availability`) for Profile. Contact no longer renders it.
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