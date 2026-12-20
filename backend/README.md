# Backend

**FastAPI** content API for the portfolio.

## Requirements

- **Python 3.11+** (3.11 or 3.12 recommended; tested with 3.14 locally)
- `venv` or similar

## Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Optional editable install: `pip install -e ".[dev]"` (requires `pyproject.toml` package layout).

## Environment

| Variable | Description |
| --- | --- |
| `APP_ENV` | `development` / `production` |
| `APP_DEBUG` | `true` / `false` |
| `CORS_ORIGINS` | Comma-separated browser origins (default `http://localhost:5173`) |

Do not commit `.env` or Google service-account JSON.

## Run

```bash
source .venv/bin/activate
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

## Health check

```bash
curl http://127.0.0.1:8000/api/v1/health
# {"status":"ok"}
```

Interactive API docs: http://127.0.0.1:8000/docs

## Tests

```bash
pytest
```

## Phase 2 scope

Implemented: app factory, settings, CORS, `/api/v1/health`.

Implemented (snapshot-backed until Phase 8 cache):

- `GET /api/v1/beyond`
- `GET /api/v1/profile` (connections / availability components)
- `POST /api/v1/contact/messages`
- `GET /api/v1/projects` (optional `?featured=true`)
- `GET /api/v1/projects/{project_id}`

Not implemented yet: Google Sheets refresh, cache scheduler, other portfolio content routes.

See [`docs/BACKEND_ARCHITECTURE.md`](../docs/BACKEND_ARCHITECTURE.md).