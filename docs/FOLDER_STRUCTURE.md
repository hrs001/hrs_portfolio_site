# Folder Structure

Monorepo: `frontend/`, `backend/`, `docs/`. **No structural changes required** for the finalized two-page architecture—existing directories are sufficient.

## Full tree (current)

```
hrs_portfolio/
├── .gitignore
├── README.md
├── docs/                    # (10 architecture files)
├── frontend/
│   ├── .env.example
│   ├── README.md
│   └── src/
│       ├── app/
│       ├── components/
│       │   ├── layout/      # SiteHeader, fixed nav, shells
│       │   ├── shared/      # ProjectCard, Modal, ProjectDetailPanel, …
│       │   └── ui/
│       ├── config/
│       ├── hooks/
│       ├── pages/           # PortfolioPage, ProjectArchivePage (exactly two)
│       ├── sections/        # portfolio/ subsection added at implementation
│       ├── services/
│       ├── styles/
│       └── utils/
└── backend/
    ├── .env.example
    ├── README.md
    ├── api/
    ├── core/
    ├── integrations/
    ├── models/
    ├── schemas/
    ├── services/            # visibility, projects, navigation, …
    └── tests/
```

Vite entry (`main.tsx`, `index.html`) will be added during scaffolding **without** removing the above folders.

### Planned subsection (implementation time only)

`frontend/src/sections/portfolio/` — one module per Portfolio section (Hero, Profile, Journey, Work, Beyond, Contact). Implemented.

**Local QA screenshots:** `docs/screenshots-responsive-qa/` (and `docs/screenshots*`) are **gitignored**—keep captures locally only.

**Do not add** `pages/ProjectDetailPage/` or `sections/projects/:id` routes.

---

## Frontend directories

### `app/`

Router with **two routes**; providers; error boundaries. No section JSX.

### `pages/`

| Belongs | Does not belong |
| --- | --- |
| `PortfolioPage`, `ProjectArchivePage` | Third route for project detail |
| Composition of layout + sections/panels | Spreadsheet parsing |

### `sections/`

Portfolio-specific scroll regions. Fetch via hooks only.

### `components/layout/`

Fixed **SiteHeader**, nav from API, skip link. Interacts with `hooks/useNavigation`, `utils` scroll helpers.

### `components/shared/`

Composite reuse across Portfolio and Archive including **modal project detail** internals.

### `components/ui/`

Primitives without domain meaning.

### `services/` / `hooks/`

Typed HTTP clients (`services/`) and **TanStack Query** hooks (proposed). No Google Sheets access. Archive selection/overlay state stays on `ProjectArchivePage` unless a small `useProjectDetail` hook wraps the detail query.

### `config/`

Section anchor ids (`hero`, `profile`, …) may live here as constants aligned with [`WEBSITE_STRUCTURE.md`](./WEBSITE_STRUCTURE.md).

---

## Backend directories

Unchanged responsibilities; emphasis:

- `core/content_cache.py` (planned) — last-known-good snapshot; swappable backend
- `services/content_refresh.py` (planned) — APScheduler job; leader-only Sheets fetch
- `services/content_pipeline.py` (planned) — validate, visibility cascade, atomic swap
- `services/projects.py` — read from cache; featured + archive filters
- `services/navigation.py` — published sections for header

Optional `types/` or `frontend/src/types/` for shared API types — **add only when scaffolding**, not required for docs phase.

---

## `docs/`

Single source of truth; update in place—no duplicate architecture files.

---

## Naming conventions

| Item | Convention |
| --- | --- |
| React components | `PascalCase.tsx` |
| Section anchors | lowercase `hero`, `profile`, `journey`, `work`, `beyond`, `contact` |
| `project_id` | stable string in Sheets and API |
| API paths | `/api/v1/projects`, `/api/v1/navigation`, … |