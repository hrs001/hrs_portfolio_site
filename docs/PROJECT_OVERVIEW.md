# Project Overview

## Purpose

This repository hosts **Harsh Srivastava’s** personal portfolio website: **modular**, **maintainable**, and **data-driven**. Content, visibility, and ordering are controlled through **Google Sheets** using **predefined React components** (Option A)—not a generic HTML renderer from spreadsheet cells.

Google Sheets **must never** introduce or select arbitrary React component types; only whitelisted `component_type` / `content_type` values map to existing components.

Ordinary updates should not require frontend code changes. **New visual component types** still require React implementation.

## Two-page website architecture

| Route | Page | Experience |
| --- | --- | --- |
| `/` | **Portfolio** | Vertical scroll: Hero → Profile → Journey → Work & Impact → Beyond → Contact & Connection |
| `/projects` | **Project Archive** | Explorer + **Quick Overview** (eight field groups; no detail route or archive modal) |

No third primary route. See [`WEBSITE_STRUCTURE.md`](./WEBSITE_STRUCTURE.md).

## Technology stack

| Layer | Technology | Status |
| --- | --- | --- |
| Frontend | React + Vite + **TypeScript** | Implemented |
| Styling | CSS Modules + semantic tokens (**light + dark**) | Implemented |
| Icons | Lucide React | Implemented |
| Server state | **TanStack Query** | Implemented (projects, beyond, health) |
| Backend | Python + FastAPI + Pydantic | Implemented (snapshot-backed APIs) |
| Scheduling | **APScheduler** (content refresh) | **Pending (Phase 8)** |
| Content source | Google Sheets API | **Pending** — v0 uses JSON snapshots + frontend fixtures |
| Version control | Git + GitHub | In use |

## Data flow

```mermaid
flowchart LR
  GS[Google Sheets]
  SCH[Scheduled refresh]
  CACHE[Last-known-good cache]
  API[FastAPI read APIs]
  FE[React via TanStack Query]
  GS --> SCH
  SCH --> CACHE
  API --> CACHE
  FE --> API
```

1. **Google Sheets** — structured tabs; `SHOW` / `HIDE` / `DRAFT`; ordering and featured flags.
2. **FastAPI** — on a schedule (startup + every 60s on **scheduler leader**): fetch Sheets, validate, apply visibility cascade, build dataset, **atomically** swap cache if valid; **never** overwrite good cache with bad data.
3. **Public HTTP handlers** — serve **cached** JSON only; **do not** call Sheets per visitor request.
4. **React** — TypeScript; `services/` + TanStack Query; **never** contacts Sheets; reads FastAPI only.

Details: [`BACKEND_ARCHITECTURE.md`](./BACKEND_ARCHITECTURE.md), [`FRONTEND_ARCHITECTURE.md`](./FRONTEND_ARCHITECTURE.md).

## Google Sheets → UI (Option A)

| Responsibility | Owner |
| --- | --- |
| Component visuals, layout, a11y, theme | React under `frontend/src/` |
| Copy, URLs, visibility, order, featured | Google Sheets |
| Publication filtering | Backend (cache build pipeline) |

**Three visibility levels:** section → component → entry ([`GOOGLE_SHEETS_SCHEMA.md`](./GOOGLE_SHEETS_SCHEMA.md)). Parent not `SHOW` → children excluded.

## Repository layout

Monorepo: `docs/`, `frontend/` (code in `frontend/src/`), `backend/`.

## What exists today

- Folders, `.env.example`, architecture documentation.
- **No** application code, dependencies, cache, scheduler, or UI.

---

## Confirmed decisions (Phase 1 — approved)

| Area | Decision |
| --- | --- |
| Frontend language | **TypeScript** |
| Theme | **Light and dark** from the beginning |
| Typography | **Hybrid:** editorial/prose for readable content; monospace for terminal-inspired UI, code, technical labels, metadata |
| Frontend layout | Preserve existing **`frontend/src/`** tree |
| Components | Predefined reusable React components; Sheets configure content/visibility only |
| Routes & sections | Two routes; five portfolio sections; single projects source; modal/overlay detail; fixed header + scroll nav |
| Visibility | Three levels; `SHOW` / `HIDE` / `DRAFT`; backend cascade |
| Cache | Last-known-good in-memory dataset; validate before publish; failed refresh keeps prior cache; atomic swap; **503** when no valid cache yet |
| Refresh schedule | Fetch on **startup** + every **60 seconds** via **APScheduler**; no Redis/Celery in v1 |
| Invalid records | Skip individual invalid rows and **log**; failed full refresh does not replace cache |
| Refresh concurrency | No overlapping refresh jobs; log success/failure; track last attempt/success timestamps |
| Multi-instance | **One scheduler leader** per deployment (documented env flag); modular cache for future shared backend |
| Visitor requests | Frontend → FastAPI **cached** responses only |

---

## Proposed defaults (awaiting final approval)

These are documented for Phase 2+ planning—**not** silently treated as approved.

| Topic | Proposed default |
| --- | --- |
| Server state | **TanStack Query** for API data |
| API surface | Resource-specific endpoints **plus** aggregate **`GET /api/v1/portfolio`** |
| Project full detail UX | **Modal** on desktop; **full-screen overlay** on mobile (shared inner content) |
| Beyond section content | **Structured fields** per entry; **optional Markdown** for suitable long-form `body` |
| Hosting | **Vercel** (frontend static/SSR app); **Render** (backend API) |
| Google credentials | Env-based secrets locally; host secret store in production; **never** in repo or frontend |
| Backend scale (v1) | **Single Render instance** for API until shared cache exists (aligns with in-memory cache) |

---

## Related documents

| Document | Focus |
| --- | --- |
| [`WEBSITE_STRUCTURE.md`](./WEBSITE_STRUCTURE.md) | Pages, nav, archive, detail UX |
| [`BACKEND_ARCHITECTURE.md`](./BACKEND_ARCHITECTURE.md) | Cache, scheduler, leader |
| [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md) | REST contract |
| [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) | Themes, hybrid typography |
| [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md) | Phases 1–10 |