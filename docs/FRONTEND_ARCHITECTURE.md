# Frontend Architecture

**Stack:** React 18+, Vite, **TypeScript**, **CSS Modules**, semantic design tokens (**light + dark**), Lucide React.

**Server state:** **TanStack Query** (`@tanstack/react-query`).

**Status:** Implemented — two routes, portfolio sections, Project Archive (desktop + mobile), projects/beyond API hooks.

## Goals

1. **Two routes** — `PortfolioPage` (`/`), `ProjectArchivePage` (`/projects`).
2. **Option A** — Predefined components; Sheets map to whitelisted types only.
3. **Data** — `services/` + TanStack Query; browser talks to **FastAPI only**.
4. **Project detail on Archive** — **Quick Overview** panel (eight approved groups). No `/projects/:id` route. Shared `Modal` / `ProjectDetailPanel` are not mounted on Archive.

## Routing

`createBrowserRouter` in `frontend/src/app/router.tsx`:

- `/` → `PortfolioPage`
- `/projects` → `ProjectArchivePage`
- `*` → `NotFoundPage`

`AppLayout`: `SiteHeader`, `main`, `useScrollToHashOnNavigate` for `/#section` after SPA navigation.

## Providers (`frontend/src/app/`)

- `QueryClientProvider`
- Theme via `theme-init.js` + `applyTheme` / `ThemeToggle` (`localStorage`, light default)
- No error boundary yet

## Data fetching

| Layer | Responsibility |
| --- | --- |
| `services/` | `apiRequest`, `projectsApi`, `beyondApi`, `profileApi`, `contactApi`, `healthApi` |
| `hooks/` | `useProjects`, `useFeaturedProjects`, `useResolvedProjectList`, `useBeyondContent`, `useProfileConnections`, … |
| `sections/` / `pages/` | Hooks + mappers; no direct `fetch` in presentational children |

### Projects (implemented)

| Query key | Endpoint | Consumers |
| --- | --- | --- |
| `["projects", "archive"]` | `GET /api/v1/projects` | Archive, Journey associated previews |
| `["projects", "featured"]` | `GET /api/v1/projects?featured=true` | Featured Work cards |
| `["projects", "detail", id]` | `GET /api/v1/projects/{id}` | `useProjectDetail` (optional; list usually sufficient) |

`resolvePublishedProjectItems` — success → API only; error → fixture preview with `ProjectDataPreviewNotice`; successful empty → real empty state.

`staleTime`: 60s for projects/beyond.

### Beyond, profile, and contact

- `GET /api/v1/beyond` — Beyond Professional Work section
- `GET /api/v1/profile` — profile **connections** (resume, social links, contact CTA) and **availability** (consumed by Contact & Connection; not rendered in Profile Overview)
- `POST /api/v1/contact/messages` — contact form

`useProfileConnections` + `resolveProfileConnections` — same preview/fallback pattern as projects (`profileConnections.fixture` on API error).

### Pending

- Aggregate `GET /api/v1/portfolio`
- Sheet-driven visibility hiding nav/sections
- `503` cold-cache UX (Phase 8)

## Portfolio page

**Order:** Hero → Profile → Journey → Work → Beyond → Contact & Connection.

Anchors: `#hero`, `#profile`, `#journey`, `#work`, `#beyond`, `#contact`.

Mix of API hooks (projects, beyond, profile connections for contact block), fixtures (hero copy, journey, achievements, profile identity/intro/activity), and env (hero + profile **images** only).

Hero **Get in Touch** calls `scrollToSection("contact")` (not `mailto:`). Header **Contact** nav uses the same anchor with `scroll-padding-top` / `scroll-margin-top` on `#contact`.

Dev-only: API health strip at bottom (`import.meta.env.DEV`).

## Project Archive

| Concern | Implementation |
| --- | --- |
| List | `useResolvedProjectList("archive")` |
| Filters | Client-side OR/AND (`projectArchiveFilters.ts`); options from published list |
| Selection | `useArchiveProjectSelection` + `?project=` |
| Overview | `ProjectQuickOverview` |
| Desktop | 35:65 grid, inline filters |
| Mobile | Tabs + filter overlay |

Two `ProjectExplorer` instances (desktop/mobile layouts) — one hidden via CSS per breakpoint.

## Theme & typography

Warm Botanical Studio tokens (`frontend/src/styles/tokens/`). Playfair Display, Inter, JetBrains Mono (self-hosted).

## Cross-references

- [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md)
- [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md)
- [`WEBSITE_STRUCTURE.md`](./WEBSITE_STRUCTURE.md)