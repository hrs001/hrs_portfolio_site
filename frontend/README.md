# Frontend

React + Vite + **TypeScript** portfolio app.

## Requirements

- **Node.js** 20+ (LTS recommended)
- **npm** 10+

## Setup

```bash
cd frontend
npm install
cp .env.example .env
```

## Environment

| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | Backend API base including `/api/v1` (default `http://localhost:8000/api/v1`) |

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server at http://localhost:5173 |
| `npm run build` | Typecheck + production build |
| `npm run lint` | ESLint |
| `npm run preview` | Preview production build |

## Routes

| Path | Page |
| --- | --- |
| `/` | `PortfolioPage` (placeholder) |
| `/projects` | `ProjectArchivePage` (placeholder) |
| `*` | `NotFoundPage` |

## Integration

With the backend running, the portfolio placeholder calls `GET /health` via TanStack Query.

## Design system (Phase 3)

CSS Modules + global tokens in `src/styles/`. See [`docs/DESIGN_SYSTEM.md`](../docs/DESIGN_SYSTEM.md).

## Structure

Application code lives under `src/` (`app/`, `pages/`, `components/`, `services/`, `hooks/`, `styles/`, `assets/`, …). See [`docs/FOLDER_STRUCTURE.md`](../docs/FOLDER_STRUCTURE.md).