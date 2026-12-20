# HRS Portfolio

Personal portfolio for **Harsh Srivastava** — **Google Sheets → FastAPI → React (TypeScript)**.

**Status:** Phase 2 scaffolding complete. Portfolio sections and CMS integration are not implemented yet.

## Quick start (local)

**Terminal 1 — backend**

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

**Terminal 2 — frontend**

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

- Frontend: http://localhost:5173  
- API health: http://localhost:8000/api/v1/health  

## Two primary pages

| Route | Page |
| --- | --- |
| `/` | Portfolio (placeholder) |
| `/projects` | Project Archive (placeholder) |

Architecture: [`docs/PROJECT_OVERVIEW.md`](./docs/PROJECT_OVERVIEW.md)

## Repository layout

```
hrs_portfolio/
├── docs/
├── frontend/     # Vite + React + TypeScript
└── backend/      # FastAPI (Python 3.11+)
```

## Documentation

| Document | Description |
| --- | --- |
| [frontend/README.md](./frontend/README.md) | Frontend setup and scripts |
| [backend/README.md](./backend/README.md) | Backend setup and health URL |
| [docs/IMPLEMENTATION_PLAN.md](./docs/IMPLEMENTATION_PLAN.md) | Phase roadmap |

## License

TBD.