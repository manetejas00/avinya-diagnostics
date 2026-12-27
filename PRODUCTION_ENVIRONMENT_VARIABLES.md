# Production Environment Variables — Avinya Diagnostics

> **Correction (27 Dec 2026):** This project is Core PHP, not Laravel. The paths and database names shown below are illustrative, **not verified Hostinger values**. Do not create a production `.env` from them until the diagnostics-only document root and database are confirmed. The actual runtime does not currently use `APP_URL` as a required key or a Laravel application key/session/cache/queue driver.

**Purpose:** This document lists all environment variable names and their descriptions for the production deployment of Avinya Diagnostics. No secret values are included. Actual values must be set by the system administrator and never committed to GitHub.

---

## 1. BACKEND (.env — at `<account>/` level, outside `public_html`)

| Variable | Description | Production Value | Example |
|---|---|---|---|
| `APP_ENV` | Application environment mode | `production` | `production` |
| `APP_DEBUG` | whether to display PHP error details | `false` | `false` |
| `APP_URL` | Base application URL (used for error messages, config) | `https://diagnostics.avinyacarefoundation.org` | `https://diagnostics.avinyacarefoundation.org` |
| `APP_TIMEZONE` | Server timezone | `Asia/Kolkata` | `Asia/Kolkata` |
| `DB_HOST` | MySQL host address | Internal Hostinger MySQL hostname | (set by admin) |
| `DB_PORT` | MySQL port | `3306` | `3306` |
| `DB_NAME` | Production database name | (created on Hostinger) | (set by admin) |
| `DB_USER` | Production database username | (created on Hostinger) | (set by admin) |
| `DB_PASS` | Production database password | (created on Hostinger) | (set by admin) |
| `STORAGE_PATH` | Path to private storage (reports, uploads) | `/home/<username>/storage` (outside `public_html`) | `/home/avinya/storage` |
| `TOKEN_TTL_DAYS` | Bearer token lifetime in days | `7` | `7` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated list of allowed CORS origins | `https://diagnostics.avinyacarefoundation.org` | `https://diagnostics.avinyacarefoundation.org` |
| `MAX_REPORT_UPLOAD_BYTES` | Maximum report upload size (bytes) | `5242880` (5 MB) | `5242880` |
| `MAX_IMPORT_UPLOAD_BYTES` | Maximum test import upload size (bytes) | `5242880` (5 MB) | `5242880` |
| `MAX_IMPORT_ROWS` | Maximum rows per test import | `5000` | `5000` |
| `PAYMENT_MODE` | Payment handling mode. `disabled` = default (no live gateway; card/online rejected, COD/pay-at-lab recorded as pending). `simulation` = QA-only: COD/Card/Pay Now recorded as PAID with a `SIM-` reference and a SIMULATED QA note; no gateway/card capture/real money. | `disabled` | `disabled` |
| `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION` | Production safety override. Simulation is ignored in production unless this is explicitly `true`. Keep `false` in production. | `false` | `false` |
| `APP_ENV_FILE` | Optional: explicit .env file path (overrides defaults) | (leave unset for default loading) | (optional) |

---

## 2. FRONTEND (.env — at project root, loaded by Vite)

| Variable | Description | Production Value | Example |
|---|---|---|---|
| `VITE_API_BASE_URL` | Base URL for API calls (overrides same-origin `/api`) | **Leave unset** for production same-origin | (unset) |
| `VITE_SITE_URL` | Site URL for canonical links, Open Graph, structured data | **Leave unset** (uses current browser origin) | (unset) |
| `VITE_TRACKING_COMING_SOON` | Controls tracking page display | `true` or `false` (per business decision) | `true` or `false` |

**Important:** `VITE_API_BASE_URL` must **not** point to `http://localhost:8000` or `http://127.0.0.1:8000` in production. For production, it is recommended to leave this variable **unset**, which causes the frontend to use same-origin `/api` (the PHP API is on the same domain).

---

## 3. Load Order and Priority (from `backend/config/bootstrap.php`)

The backend `.env` is loaded in this priority order (first found wins):

1. `APP_ENV_FILE` (if set and non-empty) — explicit path specified by this variable
2. Two levels above `public_html` — e.g., `/home/<username>/.env` (Hostinger production layout)
3. One level above `backend` — e.g., `<project-root>/.env` (local development)
4. `backend/.env` (project root, local development)

**For Hostinger production:** Place `.env` at `/home/<username>/.env` (one level above `public_html`). The bootstrap loader will find it at step 2.

**For local development:** Place `.env` at the project root (available at step 3 or 4).

---

## 4. CRITICAL RULES

| Rule | Enforcement |
|---|---|
| `.env` must never be committed to GitHub | Add `.env` to `.gitignore` (already present) |
| `.env` must be inaccessible publicly | Store outside `public_html`; Hostinger: `/home/<username>/.env` |
| `APP_DEBUG` must be `false` in production | Prevents exposure of stack traces and DB credentials |
| `DB_PASS` must not be exposed in logs, terminal, or screenshots | Mask or redact in all output |
| `VITE_API_BASE_URL` must not point to localhost in production | Use same-origin `/api` or a production URL only |
| `CORS_ALLOWED_ORIGINS` must be restricted to the production domain | Avoid `*` or localhost origins in production |
| `STORAGE_PATH` must point outside `public_html` | Ensures uploaded reports are not directly web-accessible |

---

## 5. PRODUCTION SETUP EXAMPLE

### Backend `.env` (place at `/home/<username>/.env` on Hostinger):

```
APP_ENV=production
APP_DEBUG=false
APP_URL=https://diagnostics.avinyacarefoundation.org
APP_TIMEZONE=Asia/Kolkata
DB_HOST=localhost
DB_PORT=3306
DB_NAME=avinya_diagnostics_prod
DB_USER=avinya_user
DB_PASS=[REDACTED — set by admin]
STORAGE_PATH=/home/<username>/storage
TOKEN_TTL_DAYS=7
CORS_ALLOWED_ORIGINS=https://diagnostics.avinyacarefoundation.org
MAX_REPORT_UPLOAD_BYTES=5242880
MAX_IMPORT_UPLOAD_BYTES=5242880
MAX_IMPORT_ROWS=5000
PAYMENT_MODE=disabled
PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=false
```

### Frontend `.env` (place at project root, `public/` level):

```
VITE_API_BASE_URL=(unset — uses same-origin /api)
VITE_SITE_URL=(unset — uses current browser origin)
VITE_TRACKING_COMING_SOON=true
```

---

## 6. NEVER COMMIT THESE TO GITHUB

- `APP_ENV`, `APP_DEBUG`, `DB_PASS`, `STORAGE_PATH` any value starting with `sk-`, `pk-`, `secret-`, or resembling API keys
- Any variable whose value contains real credentials, tokens, or passwords
- `CORS_ALLOWED_ORIGINS` with `*` wildcard in production

Add `.env` and `.env.example` to `.gitignore` (`.env` already excluded in `.gitignore`).
