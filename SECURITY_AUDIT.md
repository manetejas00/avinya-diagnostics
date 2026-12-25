# SECURITY AUDIT — Avinya Diagnostics

**Date:** 25 December 2026
**Scope:** authentication, authorization, customer data protection, pricing exposure, API hygiene, secrets and backups.
**Method:** source review + live read-only API checks (HTTP requests against the local API) + DB checks. No exploitation/penetration testing beyond safe read-only checks; no data modified.
**Skill references applied:** `web-security-review` (OWASP Top 10:2021 checklist), `privacy-engineering`, `web-quality-best-practices`.

## 1. Authentication

| Control | Status | Evidence |
|---|---|---|
| Password hashing | ✅ `password_hash(PASSWORD_BCRYPT)` / `password_verify` | `UserService`, `AuthController` |
| Tokens | ✅ Opaque 64-hex bearer token; **SHA-256 hash stored** in `auth_tokens` (raw token never stored); expiry `TOKEN_TTL_DAYS` (7d); revocation on logout/password change/deactivation | `TokenService`, `Auth::resolve` |
| Token checks per request | ✅ `revoked_at IS NULL`, `expires_at > NOW()`, `users.deleted_at IS NULL`, `users.status = 'active'` | `backend/helpers/Auth.php` |
| Login rate limiting | ✅ 5 attempts / 15 min per IP+email (`RateLimiter` backed by `rate_limits`) | `AuthController` |
| Public rate limiting | ✅ registration 10/10min, tracking 30/5min, contact 5/10min, cart validate 60/min, booking (existing) — 6 `RateLimiter::guard` call sites | grep |
| Registration validation | ✅ name/email/mobile regex/password min 8 + confirmation; duplicate email 422 | `AuthController` |
| Logout / password change | ✅ token revoked; change-password revokes all user tokens and issues a fresh one (prior QA) | `AuthController`/`TokenService` |

## 2. Authorization (RBAC)

- Permissions are DB-driven (`roles` → `permissions` → `role_permissions`); every `/admin/*` controller action calls `Auth::requirePermission()/requireAnyPermission()/requireRole()` (per-controller counts: AdminTest 20, AdminAppointment 13, AdminCrm 12, AdminSettings 12, AdminUser 8, AdminReport 7, AdminPatient 4, AdminPayment 4, AdminSample 4, AdminDashboard 1, Auth 3, Patient 4).
- **Verified live:** unauthenticated `GET /admin/tests` → **401**; CRM role on `/admin/tests` → **200** with internal pricing fields stripped (`has("net_amount") == false`); CRM `POST /admin/tests/bulk-pricing` → **403**; CRM dashboard cards exclude pricing cards (9 non-pricing cards returned).
- **Pricing permissions:** `pricing.view` / `pricing.manage` granted only to `super_admin` + `lab_admin`. `pricing.manage` required for any pricing field in test create/update and for bulk pricing (`assertCanChangePricing`).
- **Patient ownership:** `PatientController::context()` + `ownedAppointment()` restrict every patient endpoint to the signed-in patient's own records; reports restricted to `published/delivered` + own patient.
- **Collection staff scoping:** own appointments/samples only (403/404 otherwise); can only set `collector_on_the_way`, `collector_arrived`, `sample_collected` on own assigned bookings (other statuses 403); `received_at_lab` not permitted for collectors.
- **Single-lab cleanup:** no `test_center` role, no `centers.*` permissions, no centre columns — verified in DB and code. `test_center` accounts are disabled + soft-deleted + tokens revoked.
- **Role escalation guard:** only Super Admin can manage Admin/Super Admin accounts; last active Super Admin cannot be removed; self-delete/self-deactivate blocked (existing behaviour, code present).

## 3. Pricing exposure check (live responses)

Read-only sweep of public endpoints (`/api/public/tests?per_page=100`, `/public/tests/11`, `/public/home`, `/public/packages`, `/public/packages/1`, `/public/faqs`, `/public/meta`, `/public/time-slots`, `POST /public/cart/validate`) — searched for `net_amount | markup_percent | profit_amount | profit_margin_percent | pricing_status`: **none present** in any response. Cart validate returns only `price`, `selling_amount`, `standard_amount`, `discount_amount`, `discount_percent`, `discount_available` + catalogue display fields.

Public queries in `TestService::publicTests/publicTest/attachPackageItems` select explicit column lists (no `net_amount`/`markup_percent`/`profit_*`), and `PricingService::publicRow()` exposes only customer-safe pricing. Admin responses strip internal fields for roles without `pricing.view`.

## 4. Customer / medical data protection

| Area | Status | Evidence |
|---|---|---|
| Reports stored privately outside web root (`STORAGE_PATH`, random file names) | ✅ (code review + prior QA) | `ReportService`, `Upload` |
| Report download requires authentication + ownership + published/delivered status | ✅ `ReportService::download` checks patient ownership; patient `404` on other patients (prior QA) | `ReportService.php` |
| Report upload validation | ✅ PDF only; extension + `finfo` MIME + size limit (`MAX_REPORT_UPLOAD_BYTES` 5 MB) | `ReportService`/`Upload` (code; not re-executed) |
| SQL injection | ✅ PDO prepared statements everywhere in app code (`Database::fetchOne/fetchAll/execute` use `prepare/execute`); no string-interpolated user input found. One `PDO::exec()` exists only in the CLI import script with internally generated SQL. | grep |
| XSS | ✅ React escapes output by default; no `dangerouslySetInnerHTML`; print templates escape via `escapeHtml()` | code review |
| CSRF | ✅ N/A for API: header bearer tokens (no cookie-based auth) | `Auth` |
| CORS | ✅ allowlist via `CORS_ALLOWED_ORIGINS` (`Cors::isAllowed`) | `Cors.php` |
| Audit trail | ✅ `audit_logs` (134 rows): auth, bookings, status, assignment, samples, reports, payments, users, settings, pricing, bulk pricing, reschedule, blocked dates, exports | DB |
| Error leakage | ⚠️ local dev `.env` has `APP_DEBUG=true`; production release script writes `APP_ENV=production`, `APP_DEBUG=false` — ensure Hostinger `.env` keeps `APP_DEBUG=false` | `.env`, `deploy-hostinger-staging.sh` |
| Secrets in git | ✅ `.env` / `.env.local` gitignored and not tracked (`git ls-files .env` → 0); `.env.example` holds key names only | git |
| Backups | ✅ audit backup saved under `backups/` (gitignored, outside `public_html`); keep Hostinger backups outside the web root and off-server | this audit |

## 5. Findings

| Severity | Finding | Recommendation |
|---|---|---|
| **None critical/high** | — | — |
| Medium (known) | Payments are simulated — `online` payment is auto-marked paid with a `SIM-` reference; there is no gateway verification or webhook | Integrate a real gateway before accepting real money; keep simulated flow clearly labelled until then |
| Medium (known) | No email/SMS/WhatsApp provider — notifications are in-app only; reminders need an external integration | Configure provider + credentials before promising external notifications |
| Medium (data) | Demo accounts with the known password `Demo@1234` and demo patients/leads exist in the same database as live tests | Before production: rotate/disable demo accounts and remove demo business records (approval item) |
| Low | Auth token stored in browser `localStorage` (XSS-exposed by nature of SPA token auth) | Keep strict CSP; consider httpOnly cookie session if feasible on Hostinger |
| Low (config) | Local `.env` has `APP_DEBUG=true` | Ensure production/staging `.env` has `APP_DEBUG=false` (deploy script already does) |
| Info | Admin test/CRM/report endpoints have many permission checks; no middleware layer (checks live in controllers). A missed check in a future action would not be caught centrally | Consider a small route-level permission map in `routes/api.php` in a future refactor |
| Info | Report handover/notes & sample data visible to all staff roles with `samples.view` (not patient-restricted by collector) | Acceptable for laboratory staff; tighten if needed |

## 6. Verification summary

- Auth gating: 401 unauthenticated; patient→admin 403 (prior QA); CRM pricing fields hidden + bulk 403 (re-verified live).
- Public pricing leak sweep: clean across 8 endpoints + cart validate.
- No secrets tracked; backup verified; no destructive commands executed.
