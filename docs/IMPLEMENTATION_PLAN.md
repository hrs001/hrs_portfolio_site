# Implementation Plan

## Phase 1 — Architecture and documentation approval

- [x] Initial monorepo and docs
- [x] Two-page IA, visibility, navigation
- [x] Phase 1 decisions: TypeScript, light/dark, hybrid type, cache + APScheduler architecture

## Phase 2 — Minimal frontend and backend scaffolding

- [x] **Frontend:** Vite, React, TypeScript, React Router, TanStack Query, ESLint
- [x] Routes `/`, `/projects`, not-found
- [x] API client + health check (dev-only health strip on portfolio)
- [x] Light/dark CSS token foundation
- [x] **Backend:** FastAPI, pydantic-settings, CORS, `GET /api/v1/health`, pytest

## Phase 3 — Shared design-system foundations

- [x] Three-layer CSS tokens; CSS Modules
- [x] Self-hosted typography; theme system (light default, persisted preference, flash prevention)
- [x] `SiteHeader`, `ThemeToggle`, mobile menu, `Container`, UI primitives
- [x] Lucide icons; `HorizontalScroll`; shared `Modal` / `ProjectDetailPanel` (not used on Archive)

## Phase 4 — Portfolio sections (implemented)

| Step | Status | Notes |
| --- | --- | --- |
| **4.1 Hero** | [x] | `#hero`, env-backed image; **Get in Touch** smooth-scrolls to `#contact` |
| **4.2 Profile Overview** | [x] | `#profile`, fixtures + env images; identity/intro/activity only (no connection strip in section) |
| **4.3 Journey** | [x] | `#journey`, associated projects → Archive |
| **4.4 Featured Work** | [x] | `#work`, API featured projects + fixtures for achievements/PoR/certs |
| **4.5 Beyond** | [x] | `#beyond`, `GET /beyond` snapshot |
| **4.5b Contact** | [x] | `#contact`, `ContactPortfolioSection`, form → `POST /contact/messages`; profile connections/availability via `GET /profile` |
| **4.6 Project Archive** | [x] | Desktop 35:65, filters, eight-field Quick Overview, mobile tabs/overlay |
| **4.6.1–4.6.5** | [x] | Backend projects API, archive UI, shared TanStack project hooks |
| **4.7 Integration & polish** | [x] | Cross-route anchors, doc sync, fallback UX cleanup |

**Portfolio section order (implemented):** Hero → Profile → Journey → Work → Beyond → Contact & Connection.

## Phase 8 — Google Sheets + cache pipeline (pending)

- [ ] Sheets read integration (service account)
- [ ] Startup + **60s** APScheduler refresh; leader-only; non-overlapping runs
- [ ] Validate → atomic cache swap; last-known-good on failure
- [ ] Visibility cascade for all tabs
- [ ] Replace JSON snapshots (`projects`, `beyond`, `profile`, …) with cache-backed data
- [ ] Optional aggregate `GET /api/v1/portfolio`
- [ ] `503` when cache cold

**Current data (v0):** Static JSON snapshots in `backend/data/` for **projects**, **beyond**, and **profile** (connections + availability); contact form optional Sheets append; other portfolio copy uses frontend fixtures + env (hero/profile images only).

## Phase 9 — Expanded testing & a11y pass (partial)

- [x] Backend pytest (health, projects, beyond, profile, contact, publication rules)
- [ ] Frontend automated tests (no runner configured yet)
- [ ] Full WCAG audit with assistive tech
- [ ] E2E flows (portfolio ↔ archive, contact, filters)

## Phase 10 — Deployment (pending)

**Proposed:** Vercel frontend, Render backend (single instance v1).

- Env secrets; CORS for production origin; CI lint/test/build

## Definition of done (v1 target)

- [x] Two routes; major sections implemented
- [x] Shared Projects API (`GET /projects`, featured query, detail)
- [x] Archive Quick Overview (no project-detail route, no archive modal)
- [ ] Sheet-driven content via scheduled cache refresh
- [ ] Production deployment

## Deferred

- Auth, database, arbitrary Sheet-driven layouts
- Redis/shared cache until horizontal scale required
- Project detail modal on Archive (superseded by Quick Overview design)