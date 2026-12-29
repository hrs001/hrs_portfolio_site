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
| 3 | `#journey` | Professional Journey (experience + technical expertise) |
| 4 | `#work` | Featured Work & Impact |
| 5 | `#beyond` | Beyond Professional Work (quote and a dock of interests and reading) |
| 6 | `#contact` | Contact & Connection (form, direct/social links and resume library from Beyond API, terminal closing) |

### Featured Work

- Horizontal featured project cards from **`GET /api/v1/projects?featured=true`** (backend `featured_sort_order`). Cards share one height, using Industrial Surface Defect Detection as the reference.
- Achievements and certifications from **`GET /featured-work`** / the published snapshot. Both use the same fixed-height expandable tile rail (288px): large identifiers by default, one item expands sideways. When every tile fits comfortably, they share the viewport; when there are more entries, the rail scrolls horizontally at a readable minimum tile width; very narrow viewports stack vertically.
- Positions of Responsibility remain in the CMS/API payload and are omitted from the visible Work section.
- Visible order: Featured Projects, Achievements, Certifications.
- **View More** → `/projects`.

### Journey

- **Professional Journey:** 25% / 75% editorial grid with one continuous fine-line timeline on the project column; company context left, project narrative right. Data from CMS `experience` + project contributions.
- **Technical Expertise:** categorized skills panel (see Work section patterns).
- Academic data remains in CMS but is not rendered in the Journey UI.
- Project links resolve against **`GET /api/v1/projects`** published items only → `/projects?project=<project_id>`.

### Beyond

- Content comes from the published CMS snapshot (`content.beyond`, same shape as **`GET /api/v1/beyond`**).
- The section keeps the **Beyond** eyebrow and **Beyond Professional Work** heading.
- One quote (first visible `quote` entry) sits above the dock, with a left accent line and the Hero dark-theme gradient. Quote images are not shown.
- Interests and reading share one floating dock (`BeyondDock`) with dedicated **Interests** and **Reading & Inspiration** areas and vertical side labels.
- Interests stay on the left and Reading & Inspiration on the right at every width, with a vertical divider and vertically rotated labels. The Reading label is two lines: **Reading &** / **Inspiration**.
- The Dock keeps every interest and book in a single row at every width. When the row is wider than the container, the Dock scrolls horizontally.
- Interests show a monochrome icon and name only.
- Reading items show the same book icon, with title and author (`attribution`) underneath. Clicking opens the item's URL in a new tab.
- The dock expands as interests or books are added.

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