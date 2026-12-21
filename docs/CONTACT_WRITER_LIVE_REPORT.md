# Phase 8.3.12 — Live Contact Writer Integration Report

**Date:** 2026-12-21

---

## 1. Contact Writer configuration

Configured in `backend/.env` only (`frontend/.env` unchanged):

| Variable | Status |
|----------|--------|
| `CONTACT_STORAGE_MODE` | `google_sheets` |
| `CONTACT_SPREADSHEET_ID` | `1LICyk_hb94aIv_rlCc55R5LfHpCNmcXTYgFgHrwJZFw` |
| `CONTACT_SERVICE_ACCOUNT_CREDENTIALS_PATH` | `/Users/harshsrivastava/.config/hrs-portfolio/hrs-contact-writer.json` |

CMS Reader settings (`GOOGLE_*`) — **unchanged**.

`GoogleSheetsContactStorage` now expands `~` in credential paths via `Path.expanduser()` (supports tilde paths if used).

---

## 2. Credential verification (paths / identities only)

| Account | Path | `client_email` |
|---------|------|----------------|
| Contact Writer | `/Users/harshsrivastava/.config/hrs-portfolio/hrs-contact-writer.json` | `hrs-contact-writer@hrs-portfolio-cms.iam.gserviceaccount.com` |
| CMS Reader | `/Users/harshsrivastava/.config/hrs-portfolio/hrs-cms-reader.json` | `hrs-cms-reader@hrs-portfolio-cms.iam.gserviceaccount.com` |

Both files exist and are readable. **Credential JSON contents were not logged.**

**Scopes (code):**

- Contact append: `https://www.googleapis.com/auth/spreadsheets` (`integrations/google_sheets_contact.py`)
- CMS fetch: `https://www.googleapis.com/auth/spreadsheets.readonly` (`integrations/google_sheets_cms.py`)

---

## 3. Spreadsheet worksheet setup (one-time)

The contact spreadsheet initially had a single tab titled **`Sheet1`**, while the integration appends to **`Contact Messages!A:D`**.

**Action taken:** Renamed tab `Sheet1` → **`Contact Messages`** via Sheets API (structure only; **no existing data rows** were present or altered). This matches the documented worksheet name and enables append without changing application code.

---

## 4. Live append result

**POST** `/api/v1/contact/messages` with:

- **Name:** Portfolio CMS Integration Test  
- **Email:** integration-test@example.com  
- **Message:** Phase 8.3.12 — Google Sheets Contact Writer live integration verification.

**Response:** `200` — `stored: true`, `notification_sent: false` (SMTP not configured; expected).

---

## 5. Test row verification

Read back via Contact Writer credentials (`Contact Messages!A:D`):

| Column | Value |
|--------|--------|
| name | Portfolio CMS Integration Test |
| email | integration-test@example.com |
| message | Phase 8.3.12 — Google Sheets Contact Writer live integration verification. |
| submitted_at | `2026-12-21 01:44:39 UTC` |

- **Matching rows:** exactly **1**
- **Timestamp format:** matches `%Y-%m-%d %H:%M:%S UTC`
- **Duplicate test rows:** none

---

## 6. Permission isolation (live credential checks)

| Check | Result |
|-------|--------|
| CMS Reader → CMS workbook (`152uPB6…`) | **Allowed** |
| CMS Reader → Contact workbook (`1LICyk…`) | **Denied** (HTTP 403) |
| Contact Writer → Contact workbook metadata | **Allowed** |
| Contact Writer → CMS workbook | **Denied** (HTTP 403) |

Service accounts and spreadsheet IDs remain **separate**; isolation behaves as designed.

---

## 7. API validation and error handling

| Case | Result |
|------|--------|
| Honeypot (`website` set) | `200`, success message, **no row** stored for bot email |
| Invalid payload (empty name / bad email) | `422` |
| Failed append (before worksheet rename) | `500` server error; response did **not** include credential material |
| Missing contact Google config | Covered by unit tests (`build_contact_storage` → memory fallback) |
| Google API errors from storage | Propagate to handler; covered by `test_google_sheets_contact_storage_propagates_api_errors` |

SMTP / notification failure does not block storage (message text indicates delayed notification).

---

## 8. CMS Reader regression

After Contact Writer enablement:

- `GET /api/v1/health` → `200`, `content_cache.ready: true`
- Live CMS cache refresh unchanged (scheduler + `GOOGLE_*` only)

---

## 9. Test and build results

| Suite | Result |
|-------|--------|
| `pytest -q` (backend) | **109 passed**, 2 skipped |
| `npm run typecheck` | Pass |
| `npm test` | 17 passed |
| `npm run build` | Pass |
| `npm run lint` | Pass (existing `useProjects` hook warning) |

Helper script: `backend/scripts/contact_live_verify.py` (re-run skips duplicate live POST if configured).

---

## 10. Unresolved / notes

- **SMTP** not configured — `notification_sent: false` is expected.
- Re-running the live POST script without guard will append **another** test row; use only for repeat verification.
- Contact spreadsheet should keep the tab name **`Contact Messages`** and columns **A–D** (name, email, message, submitted_at).

**Confirmations:** Contact Writer credentials and CMS Reader credentials were not cross-mixed; no credential contents committed; Contact Form API contract unchanged.

**Phase 8.3.12 complete.** No production deployment or Phase 8.3.13 started.