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
| `GOOGLE_SPREADSHEET_ID` | CMS workbook ID (`HRS_Portfolio_CMS`) — Phase 8 cache read |
| `GOOGLE_SERVICE_ACCOUNT_CREDENTIALS_PATH` | CMS Reader SA JSON path (outside repo) |
| `CONTENT_SCHEDULER_ENABLED` | Periodic CMS cache refresh (`true` / `false`) |
| `CONTENT_SCHEDULER_LEADER` | Run scheduler on this process only (`true` / `false`) |
| `CONTENT_REFRESH_INTERVAL_SECONDS` | CMS refresh interval (default `60`) |
| `CONTACT_STORAGE_MODE` | `memory` or `google_sheets` |
| `CONTACT_SPREADSHEET_ID` | Contact Messages workbook ID |
| `CONTACT_SERVICE_ACCOUNT_CREDENTIALS_PATH` | Contact Writer SA JSON path (outside repo) |

Do not commit `.env` or Google service-account JSON. Use separate credentials for CMS Reader vs Contact Writer.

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

CMS cache refresh runs on app startup (lifespan) with optional APScheduler interval jobs (`pip install -e ".[cms]"`). Content API routes still use JSON snapshots until Phase 8.3.7+ wiring.

See [`docs/BACKEND_ARCHITECTURE.md`](../docs/BACKEND_ARCHITECTURE.md).