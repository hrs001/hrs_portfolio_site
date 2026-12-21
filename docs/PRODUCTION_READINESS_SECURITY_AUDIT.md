# Production Readiness & Security Audit — Phase 8.3.13

**Date:** 2026-12-21  
**Scope:** HRS portfolio (React/Vite frontend, FastAPI backend, Google Sheets CMS Reader + Contact Writer, ContentCache LKG)

**Verdict: READY WITH CONDITIONS** (see §12)

---

## 1. Overall summary

The architecture separates **CMS read** and **Contact append** correctly at the Google Sheets layer. Repository hygiene for secrets is good (`.env` ignored, no SA JSON in tree, no `private_key` in `HEAD`). Automated tests, typecheck, lint, and production builds pass.

**Conditions before public production cutover:**

1. Set **`APP_ENV=production`** and **`APP_DEBUG=false`** on the API host (disables interactive OpenAPI/docs and debug tracebacks).
2. Set **`CORS_ORIGINS`** to the exact HTTPS site origin(s) (no wildcard with `allow_credentials=True`).
3. Populate the **CMS workbook** (`sections`, `site_config`, content tabs) so the live cache serves real portfolio content (currently structurally valid but largely empty — see Phase 8.3.11).
4. Run **one** backend worker with **`CONTENT_SCHEDULER_LEADER=true`** per deployment (or disable scheduler on non-leader replicas).
5. Plan **HTTPS** termination and **`VITE_API_BASE_URL`** pointing at the public API base (names only in §10).

**No security incident identified** (no committed credentials detected). **Do not rotate** service accounts based on this audit alone.

---

## 2. Findings by severity

### Critical

| ID | Finding | Status |
|----|---------|--------|
| — | None | — |

### High

| ID | Finding | Status |
|----|---------|--------|
| H1 | **`APP_DEBUG=true` in local `.env`** enables FastAPI debug behavior and (before fix) always exposed `/docs`. Production must set `APP_DEBUG=false`. | **Mitigated in code** — OpenAPI routes now gated on `APP_DEBUG`; **ops action required** on deploy |
| H2 | **`CORS_ORIGINS` defaults to localhost** — production must list real HTTPS origins. `allow_credentials=True` requires explicit origins, not `*`. | **Unresolved (configuration)** |

### Medium

| ID | Finding | Status |
|----|---------|--------|
| M1 | **In-memory contact rate limit** (`InMemoryRateLimiter`) is per process; ineffective across multiple API replicas without sticky sessions or shared store. | Documented |
| M2 | **No security headers middleware** (HSTS, CSP, X-Frame-Options, etc.) on FastAPI. Often provided by reverse proxy; not in app code. | Documented |
| M3 | **Live CMS spreadsheet empty** — cache ready but sections unpublished; public site would appear blank. Content ops, not code defect. | Unresolved (content) |
| M4 | **`backend/data/*_snapshot.json`** legacy JSON still in repo; runtime portfolio APIs use **ContentCache**, not these files. Risk of confusion / stale dev data. | Documented (cleanup candidate) |
| M5 | **Contact append failures** surface as **HTTP 500** without sanitizing Google errors in all paths; `sanitize_refresh_error` pattern exists for CMS refresh only. | Partial — no credential leakage observed in CMS refresh; contact errors should be monitored |
| M6 | **`frontend/.env` retains unused `VITE_HERO_*` / `VITE_PROFILE_*`** — not secrets, but redundant after CMS migration; could confuse operators. | Low priority cleanup |

### Low

| ID | Finding | Status |
|----|---------|--------|
| L1 | FastAPI **interactive docs** linked in `backend/README.md` for all environments. | README still dev-oriented |
| L2 | React **`fetchPriority`** console warning (Hero image). | Cosmetic |
| L3 | ESLint **useProjects** hook dependency warning. | Pre-existing |
| L4 | **pip audit** unavailable in current pip version; rely on `npm audit` (0 prod vulns) and manual dependency pins. | Documented |

---

## 3. Findings fixed in this phase

| Change | Rationale |
|--------|-----------|
| `core/app.py` — disable `/docs`, `/redoc`, `/openapi.json` when `APP_DEBUG=false` | Reduces API surface and schema disclosure in production |
| `backend/.env.example` — production notes for `APP_ENV`, `APP_DEBUG`, `CORS_ORIGINS` | Documents required deploy settings (names only) |
| `tests/conftest.py` (from 8.3.12) — force `CONTACT_STORAGE_MODE=memory` in pytest | Prevents accidental live Google writes during tests when dev `.env` uses Sheets |

---

## 4. Unresolved (require ops / content / future work)

- Production **HTTPS** and **CORS** origin list on hosting platform  
- **CMS sheet content** population (`sections` SHOW rows, `site_config`, media URLs)  
- Optional **security headers** at CDN/reverse proxy  
- **Multi-instance** rate limiting if scaling API horizontally  
- Retire **legacy** `backend/data/*.json` and unused frontend fixtures when confirmed unused  
- **SMTP** optional for contact notification (`notification_sent: false` is acceptable)

---

## 5. Google service-account isolation (live checks, no new contact rows)

Probe used metadata `get` and `values.append` **only where denied (403)** — **no successful append** during audit.

| Check | CMS Reader | Contact Writer |
|-------|------------|----------------|
| Read CMS workbook | Allowed | **403 Denied** |
| Read Contact workbook | **403 Denied** | Allowed |
| Append Contact Messages | **403 Denied** | (not exercised — prior 8.3.12 verified append) |
| Append CMS workbook | **403 Denied** | **403 Denied** |

**Scopes (code):**

- CMS: `spreadsheets.readonly`  
- Contact: `spreadsheets` (append-only in practice via sheet-level sharing)

**IAM:** Project-level roles were **not** audited in GCP Console (out of repo scope). Verify in console that each SA has minimal roles (typically none beyond Sheets ACLs if using domain-wide / sheet sharing only).

---

## 6. Secrets & environment audit

| Item | Result |
|------|--------|
| `.gitignore` | Ignores `.env`, `.env.*`; allows `.env.example` |
| Git-tracked secrets | **None** — `git grep private_key` on `HEAD` clean; no `*.json` SA keys in repo |
| `backend/.env` | **Not tracked** (local only); contains CMS + Contact IDs/paths — **values not reproduced here** |
| `frontend/.env` | **Not tracked**; only public asset paths + `VITE_API_BASE_URL` class vars in local copy |
| `frontend/.env.example` | **Only `VITE_API_BASE_URL`** documented |
| `VITE_*` secrets | **None** — no backend keys exposed to Vite bundle |
| Credential JSON in repo | **None** |

---

## 7. Backend security

| Area | Assessment |
|------|------------|
| **CORS** | Explicit origin list; methods `GET`, `POST`, `OPTIONS`; `allow_credentials=True` — requires careful production origin list |
| **Validation** | Pydantic on contact payload; CMS pipeline validates worksheets |
| **Contact honeypot** | `website` field → success response, **no store** |
| **Rate limit** | In-memory per client key (`CONTACT_RATE_LIMIT_*`) |
| **Errors** | CMS refresh errors sanitized (`sanitize_refresh_error`); unhandled contact Google errors may 500 — no key material in CMS sanitizer paths |
| **Auth** | Public read APIs by design; contact POST public with rate limit — documented |
| **OpenAPI** | Hidden when `APP_DEBUG=false` (after fix) |
| **Trusted Host** | Not implemented — rely on platform/host firewall |
| **Logging** | Contact memory mode logs email only; avoid turning DEBUG on in prod |

---

## 8. Frontend security

| Area | Assessment |
|------|------------|
| **HTML injection** | No `dangerouslySetInnerHTML` / `innerHTML` |
| **External links** | `target="_blank"` paired with `rel="noopener noreferrer"` (email links same-tab) |
| **CMS images** | URLs from API rendered in `<img src>` — trust CMS content; use HTTPS URLs in Sheets |
| **API errors** | TanStack Query + `ErrorState`; 503 distinguished from other errors |
| **Env exposure** | Build embeds only `VITE_*` from env; example documents API URL only |
| **Fixtures** | Not used on live homepage path when API succeeds (Phase 8.3.8+) |

---

## 9. CMS reliability

| Topic | Result |
|-------|--------|
| Startup refresh | Lifespan calls `run_configured_cms_refresh`; failures recorded, LKG preserved |
| Scheduler | `CONTENT_SCHEDULER_ENABLED` + `CONTENT_SCHEDULER_LEADER`; overlap protection in scheduler module |
| LKG | Covered by `test_content_cache`, `test_content_refresh`, `test_lkg_served_after_failed_refresh_attempt` |
| Cache readiness | `GET /health` exposes `content_cache.ready` and sanitized `last_error` |
| Pipeline failures | Fatal issues block publish; non-fatal logged in issue count |
| Unavailable cache | Portfolio routes → **503** via `require_cms_snapshot` |
| Fixture fallback | **None** in production API paths |
| Tests | `109 passed`, `2 skipped` (optional-google-dep skips) |

Failure scenarios validated **via mocked/isolated tests**, not by corrupting live workbook or clearing live cache.

---

## 10. Contact reliability

| Topic | Result |
|-------|--------|
| Writer isolation | Separate spreadsheet ID + credentials from CMS |
| Storage failure | Exception propagates → **not** honeypot-style false success |
| Honeypot | Documented behavior in `ContactService.submit` |
| Validation | 422 on invalid email / empty fields |
| Live append | Verified in 8.3.12; **not repeated** in this audit |
| Pytest isolation | `CONTACT_STORAGE_MODE=memory` forced in `conftest` |

---

## 11. Test & build results

| Check | Result |
|-------|--------|
| `pytest -q` | **109 passed**, 2 skipped |
| `npm test` | 17 passed |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass (1 pre-existing warning) |
| `npm run build` | Pass |
| `npm audit --omit=dev` | **0 vulnerabilities** |

---

## 12. Required production environment variables (names only)

**Backend**

- `APP_ENV`
- `APP_DEBUG`
- `CORS_ORIGINS`
- `GOOGLE_SPREADSHEET_ID`
- `GOOGLE_SERVICE_ACCOUNT_CREDENTIALS_PATH`
- `CONTENT_SCHEDULER_ENABLED`
- `CONTENT_SCHEDULER_LEADER`
- `CONTENT_REFRESH_INTERVAL_SECONDS`
- `CONTACT_STORAGE_MODE`
- `CONTACT_SPREADSHEET_ID`
- `CONTACT_SERVICE_ACCOUNT_CREDENTIALS_PATH`
- `CONTACT_RATE_LIMIT_MAX`
- `CONTACT_RATE_LIMIT_WINDOW_SECONDS`
- Optional: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `CONTACT_NOTIFY_EMAIL`, `CONTACT_NOTIFY_FROM_EMAIL`

**Frontend (build-time)**

- `VITE_API_BASE_URL`

---

## 13. Hosting & deployment requirements

| Component | Guidance |
|-----------|----------|
| **Frontend** | `npm run build` → static `frontend/dist/`; serve over **HTTPS** (CDN or static host) |
| **Backend** | `pip install -e ".[cms]"` (or `.[google]` + scheduler); `uvicorn main:app --host 0.0.0.0 --port $PORT` behind TLS terminator |
| **API URL** | Set `VITE_API_BASE_URL` at **build** to `https://<api-host>/api/v1` |
| **CORS** | Backend `CORS_ORIGINS` must match frontend origin exactly |
| **Health** | Monitor `GET /api/v1/health` — alert if `content_cache.ready` is false beyond startup grace |
| **Scheduler** | Single leader per deployment (`CONTENT_SCHEDULER_LEADER=true` on one process) |
| **Credentials** | SA JSON on server filesystem **outside** repo, mode `600` |
| **Images** | CMS URLs or `frontend/public/` paths; prefer HTTPS CDN URLs in Sheets |
| **Rollback** | Redeploy prior build artifacts; ContentCache LKG retains last good CMS snapshot on failed refresh |
| **Logging** | Aggregate API logs; avoid logging request bodies from contact form |

No deployment performed in this phase.

---

## 14. Go / no-go recommendation

**READY WITH CONDITIONS**

**Go** for controlled production deployment **after**:

1. `APP_DEBUG=false` and production `CORS_ORIGINS` on the API  
2. CMS workbook populated so `content_cache` serves intended public content  
3. HTTPS for both site and API (or same-site proxy strategy documented)  
4. Explicit decision on rate limiting if running **>1** API instance  

**No-go** if sheet isolation or credential files are misconfigured (403 matrix above must hold).

---

*Phase 8.3.13 complete. No deploy, DNS, credential rotation, or Google sharing changes were made.*