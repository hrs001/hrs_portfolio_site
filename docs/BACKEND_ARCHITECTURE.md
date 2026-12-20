# Backend Architecture

**Stack (intended):** Python 3.11+, FastAPI, Pydantic v2, Google Sheets client, **APScheduler**.

**Status (v0):** FastAPI app with CORS, health, snapshot-backed **`GET /projects`**, **`GET /beyond`**, **`GET /profile`**, **`POST /contact/messages`**. Google Sheets scheduled cache refresh and aggregate portfolio APIs are **not implemented** (Phase 8).

## Role

- Sole integration with Google Sheets (read-only service account).
- **Scheduled** fetch → validate → visibility cascade → build canonical dataset → **last-known-good cache**.
- **Request handlers read cache only**—visitors never trigger a Sheets round-trip.
- JSON contracts for Portfolio and Project Archive.

Credentials stay on the server; never exposed to the frontend.

## Content cache and refresh (approved architecture)

### Goals

| Requirement | Behaviour |
| --- | --- |
| Last-known-good | Serve the most recently **fully validated** dataset |
| Failed refresh | **Do not** replace existing cache |
| Partial updates | **Never** expose partially built data—atomic swap only after full validation |
| Cold start | If no valid cache exists yet, content APIs return **`503 Service Unavailable`** |
| Modular design | `ContentCache` (or equivalent) behind an interface swappable for Redis/shared store later |

### Scheduled refresh

```mermaid
sequenceDiagram
  participant APP as App lifespan
  participant SCH as APScheduler
  participant JOB as Refresh job
  participant GS as Google Sheets
  participant VAL as Validate and filter
  participant CACHE as Content cache

  APP->>JOB: Refresh on startup
  SCH->>JOB: Every 60 seconds
  JOB->>JOB: Skip if refresh already running
  JOB->>GS: Fetch all required tabs
  GS-->>JOB: Raw rows
  JOB->>VAL: Schema + visibility + row rules
  alt Entire dataset valid
    VAL->>CACHE: Atomic replace snapshot
    JOB->>JOB: Log success; update last_success_at
  else Dataset invalid or Sheets error
    JOB->>JOB: Log failure; keep existing cache
  end
```

| Setting | Value |
| --- | --- |
| Initial fetch | **Immediately on application startup** (leader only) |
| Interval | **60 seconds** |
| Scheduler library | **APScheduler** (lightweight; no Celery/Redis in v1) |

Planned modules (within existing folders): e.g. `core/content_cache.py`, `services/content_refresh.py`, `services/content_pipeline.py`, scheduler registration in `core/lifespan.py`.

### Validation before publish

On each refresh attempt, before writing cache:

1. **Schema / column** checks per [`GOOGLE_SHEETS_SCHEMA.md`](./GOOGLE_SHEETS_SCHEMA.md).
2. **Required fields** on rows earmarked for publication.
3. **Visibility cascade** (levels 1 → 2 → 3); only `SHOW` in output snapshot.
4. **Allowlists** for `component_type` / `content_type` (Option A).
5. **Invalid individual rows** — **skip and log**; do not fail the entire dataset unless configuration is fundamentally broken (policy: skip row-level issues; fail refresh if zero valid snapshot can be built—implementation may treat empty required tabs as invalid refresh).

If validation fails for the **whole** snapshot, previous cache remains.

### Concurrency and observability

| Safeguard | Planned implementation |
| --- | --- |
| Overlapping jobs | Mutex / `asyncio.Lock` / job flag—second tick waits or skips |
| Timestamps | `last_refresh_attempt_at`, `last_refresh_success_at` (UTC ISO) |
| Logging | Info on success; warning/error on fetch/validation failures with counts |
| Health | Expose cache readiness + timestamps via `GET /health` (see API doc) |

### Multi-instance / scheduler leader

**Do not** run independent 60s schedulers on every replica (duplicate Sheets traffic and race conditions).

**Approved approach:**

- Env flag e.g. `CONTENT_SCHEDULER_LEADER=true` on **exactly one** process/service.
- Only the leader registers APScheduler and performs refresh jobs.
- All instances **may** serve HTTP; each holds a copy of cache **only if** they share memory (single instance) or a **future** shared cache backend.

**Proposed deployment (awaiting approval):** **One Render web service instance** for the API in v1 so in-memory last-known-good matches the leader. Scaling out requires shared cache (Redis, etc.) via the modular `ContentCache` interface—documented for later, not in v1 infra.

### Request path (visitor traffic)

```mermaid
flowchart LR
  FE[Frontend]
  RT[api route]
  CACHE[Content cache]
  FE --> RT
  RT --> CACHE
```

Route handlers resolve `GET /projects`, `GET /portfolio`, etc. from the in-memory snapshot. **No** `integrations/google_sheets` call in the request path.

## Visibility pipeline (inside refresh job)

Same rules as before, applied when **building** the cache snapshot:

1. `visibility_status == SHOW` only at each level.
2. Section not `SHOW` → exclude all section content.
3. Component not `SHOW` → omit block and dependent rows.
4. `HIDE` and `DRAFT` excluded from public snapshot.
5. Single `projects` tab; `featured` + dual sort columns.

## Layer responsibilities

| Layer | Responsibility |
| --- | --- |
| `integrations/` | Sheets client; used **only** from refresh job |
| `services/content_refresh.py` | Orchestrate fetch + pipeline + cache swap |
| `services/content_pipeline.py` | Validation, cascade, mapping to domain snapshot |
| `core/content_cache.py` | Store/retrieve snapshot; atomic replace |
| `services/projects.py` etc. | Read **from cache**; filter for query params (`featured=true`) |
| `api/` | HTTP codes: `503` if cache not ready; `404` for unpublished/missing entities |
| `schemas/` | Pydantic models for API + internal snapshot |
| `core/` | Settings, logging, lifespan, scheduler leader gate |

## Error handling (content APIs)

| Case | HTTP |
| --- | --- |
| Cache not ready (never had successful refresh) | **503** |
| Cache ready; Sheets down on background refresh | **200** with last-known-good |
| Unpublished section / missing project | **404** |
| Upstream misconfiguration (dev) | **500** + tests/alerts |

## Security

- Read-only service account; JSON or env-assembled secret—**proposed:** env / host secrets (see PROJECT_OVERVIEW).
- CORS: Vercel frontend origin(s).
- No write APIs in v1.

## Deferred infrastructure

- Redis, Celery, distributed job queues—not in v1.
- Per-request Sheets reads—not permitted.

## Related docs

- [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md)
- [`GOOGLE_SHEETS_SCHEMA.md`](./GOOGLE_SHEETS_SCHEMA.md)
- [`PROJECT_OVERVIEW.md`](./PROJECT_OVERVIEW.md)