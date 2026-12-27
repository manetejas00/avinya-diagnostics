# QA Execution Report

**Project:** Avinya Diagnostics (Test Path Lab)  
**Date:** 2026-12-27 (local QA run)  
**Environment:** local dev — PHP 8.5.4 built-in server (`http://127.0.0.1:8000`, router `backend/router.php`), Vite dev server (`http://localhost:5173`), MySQL `avinya_diagnostics` (root, local), macOS, Node v20.17.0.  
**Payment mode under test:** `PAYMENT_MODE=simulation` (QA only). No real gateway. No real money.

## 1. What was executed

| Suite | Command | Result artifact |
|---|---|---|
| API / integration / security / performance | `node tests/qa/run-all.mjs` | `tests/qa/results/api-results.json`, `tests/qa/results/api-summary.json` (gitignored local outputs) |
| Browser end-to-end (real Chromium) | `QA_RUN_ID=QA5BRW node tests/qa/browser-e2e.mjs` | `tests/qa/results/browser-results.json`, screenshots in `tests/qa/artifacts/screens/` (gitignored local outputs) |
| Production build | `npm run build` | Passed (Vite build completed; chunk-size warning only) |
| Production simulation guard | PHP built-in servers with `APP_ENV=production PAYMENT_MODE=simulation` (+ allow flag false) | `/api/public/meta` returned `payment_simulation=false`, `payment_mode=disabled` (safe) |

## 2. Metrics

Pass rate formula (as required): **Pass Rate = (Passed Tests / Executed Tests) × 100**. Blocked tests excluded from executed denominator.

### API / integration / security / performance suite

| Metric | Value |
|---|---:|
| Total test cases | 135 |
| Passed | 134 |
| Failed | 1 |
| Blocked | 0 |
| Executed (excl. blocked) | 135 |
| Pass rate | 99.3% |

### Browser E2E suite (Playwright Chromium)

| Metric | Value |
|---|---:|
| Total test cases | 26 |
| Passed | 26 |
| Failed | 0 |
| Blocked | 0 |
| Executed (excl. blocked) | 26 |
| Pass rate | 100.0% |

### Combined

| Metric | Value |
|---|---:|
| Total test cases | 161 |
| Passed | 160 |
| Failed | 1 |
| Blocked | 0 |
| Executed (excl. blocked) | 161 |
| Pass rate | 99.4% |

> The two suites overlap in intent (both cover booking/payment flows) but are tracked as separate test IDs because they exercise different layers (API/DB vs real browser UI).

## 3. Module / area results (API suite)

| Module | Total | Pass | Fail | Blocked |
|---|---:|---:|---:|---:|
| Admin Dashboard | 2 | 2 | 0 | 0 |
| API | 1 | 1 | 0 | 0 |
| Appointments | 10 | 10 | 0 | 0 |
| Audit | 1 | 1 | 0 | 0 |
| Authentication | 20 | 20 | 0 | 0 |
| Authorization | 3 | 3 | 0 | 0 |
| Booking | 16 | 16 | 0 | 0 |
| Cart | 1 | 1 | 0 | 0 |
| Catalogue | 11 | 11 | 0 | 0 |
| Contact | 3 | 3 | 0 | 0 |
| CRM | 1 | 1 | 0 | 0 |
| FAQs | 2 | 2 | 0 | 0 |
| Home | 1 | 1 | 0 | 0 |
| Packages | 2 | 2 | 0 | 0 |
| Patient Account | 12 | 12 | 0 | 0 |
| Patients | 1 | 1 | 0 | 0 |
| Payments | 7 | 7 | 0 | 0 |
| Performance: Authenticated API | 1 | 1 | 0 | 0 |
| Performance: Caching | 1 | 1 | 0 | 0 |
| Performance: Concurrency | 1 | 1 | 0 | 0 |
| Performance: Indexes | 1 | 1 | 0 | 0 |
| Performance: N+1 Queries | 3 | 3 | 0 | 0 |
| Performance: Payload Size | 1 | 1 | 0 | 0 |
| Performance: Public API | 1 | 1 | 0 | 0 |
| RBAC | 2 | 2 | 0 | 0 |
| Reports | 6 | 6 | 0 | 0 |
| Samples | 1 | 1 | 0 | 0 |
| Security: Authentication | 1 | 1 | 0 | 0 |
| Security: Authorization | 3 | 3 | 0 | 0 |
| Security: CORS | 1 | 1 | 0 | 0 |
| Security: CSRF | 1 | 1 | 0 | 0 |
| Security: Data Exposure | 1 | 1 | 0 | 0 |
| Security: Dependencies | 1 | 0 | 1 | 0 |
| Security: Enumeration | 1 | 1 | 0 | 0 |
| Security: Error Handling | 1 | 1 | 0 | 0 |
| Security: Headers | 1 | 1 | 0 | 0 |
| Security: Rate Limiting | 1 | 1 | 0 | 0 |
| Security: SQL Injection | 2 | 2 | 0 | 0 |
| Security: Upload | 1 | 1 | 0 | 0 |
| Security: Web Server | 1 | 1 | 0 | 0 |
| Security: XSS | 1 | 1 | 0 | 0 |
| Settings | 2 | 2 | 0 | 0 |
| System | 1 | 1 | 0 | 0 |
| Tests | 1 | 1 | 0 | 0 |
| Tracking | 1 | 1 | 0 | 0 |
| Users | 1 | 1 | 0 | 0 |

## 4. Browser E2E coverage (all PASS)

| ID | Scenario | Status |
|---|---|---|
| BRW-01 | Home page renders hero, navigation and confirmed brand footer in a real browser | PASS |
| BRW-02 | Public pages render with a heading and without console errors or error states | PASS |
| BRW-03 | Test catalogue search, category filter, sort and empty state work through the UI | PASS |
| BRW-04 | Test detail page adds an item to the cart and updates the header cart badge | PASS |
| BRW-05 | Cart page lists the added item with a matching subtotal | PASS |
| BRW-06 | Protected routes redirect unauthenticated visitors to the sign-in page | PASS |
| BRW-07 | New patient registers through the UI and lands on the patient account | PASS |
| BRW-08 | Cart persists after registration and "Continue to booking" opens the booking flow | PASS |
| BRW-09 | Patient completes a home-collection booking paying Cash on Delivery (COD) via the UI with simulated success | PASS |
| BRW-10 | Patient completes a booking paying Card Payment via the UI with simulated success | PASS |
| BRW-11 | Mobile-width (390px) patient completes a Pay Now / Online Payment booking with simulated success and no layout overflow | PASS |
| BRW-12 | Patient appointments list shows the three new bookings with paid status and references | PASS |
| BRW-13 | Patient invoices page lists the simulated invoices and the invoice modal shows payment records | PASS |
| BRW-14 | Patient cancels the simulated Card booking through the confirmation modal | PASS |
| BRW-15 | Signed-in patient opening /admin sees Access denied, not admin data | PASS |
| BRW-16 | Patient logs out of the portal and loses protected-route access | PASS |
| BRW-17 | Invalid sign-in shows a generic error, then the laboratory admin signs in and sees the dashboard | PASS |
| BRW-18 | Admin finds the COD booking by reference in Appointments and the detail page shows simulated payment details | PASS |
| BRW-19 | Admin payment modal opens from appointment detail with simulation options and notice, then closes without saving | PASS |
| BRW-20 | Admin payments page finds simulated payments by reference and method filter, and the invoices tab lists invoices | PASS |
| BRW-21 | Every admin module route renders for the laboratory admin without access-denied or load errors | PASS |
| BRW-22 | Admin logs out from the sidebar and /admin redirects to sign-in again | PASS |
| BRW-23 | Responsive sweep at 1920, 1440, 1366, 768, 390 and 375 px shows no horizontal overflow or console errors | PASS |
| BRW-24 | Mobile navigation drawer opens, navigates and closes at 390px | PASS |
| BRW-25 | Accessibility smoke check on login, register, tests, cart and booking-related forms | PASS |
| BRW-26 | Unknown route shows the branded 404 page and contact page exposes only confirmed contact channels | PASS |

## 5. Payment simulation validation (executed)

- **COD (UI + API/DB):** booking completed in browser; confirmation showed Paid + "Cash on Delivery (COD)"; invoice modal showed SIM reference and SIMULATED note; DB row `payment_status=paid`, `payments.status=paid`, `payments.reference=SIM-...`, SIMULATED note, `paid_at` set, one payment row.
- **Card (UI + API/DB):** booking completed in browser with Card selected; no card number/CVV/expiry fields requested; confirmation showed Paid + "Card Payment"; SIM reference/notes present; DB consistent.
- **Pay Now / Online (UI + API/DB, mobile 390x844):** booking completed; no gateway redirect; confirmation showed Paid + "Pay Now / Online Payment"; SIM reference/notes present; DB consistent.
- **Admin visibility:** admin appointment detail showed method, Paid status, SIM reference, Paid at, invoice; admin payment modal showed simulation notice and COD/Card/Online options; admin Payments list showed SIMULATED rows and method filter worked; Invoices tab showed paid invoice.
- **API negative/guard cases (suite):** duplicate payment row blocked (unique constraint / existing-row guard), payment update rejects invalid method/amount/status, card/online require simulation mode (asserted by code path; production guard confirmed by meta), amount mismatch rejected.
- **Idempotency:** `payments` has unique `appointment_id` (migration applied); duplicate-record test passed.
- **Production safety:** with `APP_ENV=production` and simulation requested but allow flag false, meta reports simulation disabled.

## 6. Security & robustness checks executed

- SQL injection probes on login/search/booking (parameterised queries held) — PASS.
- Reflected/stored XSS probes (contact/booking fields) — PASS (stored values encoded/handled; no executable script).
- Auth required on protected endpoints; patient cannot access admin routes/data (API + browser) — PASS.
- IDOR: patient cannot read another patient's appointment/invoice — PASS.
- Privilege escalation (patient role cannot access admin users/settings/audit/payments write) — PASS.
- Rate limiting present on login endpoint — PASS.
- Session/token invalidation on logout (server-side token rejection verified in browser+API check) — PASS.
- Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store`) and no PHP version leak — PASS.
- Upload validation (non-PDF/oversize/invalid) — PASS.
- CORS restricted to configured origins — PASS.
- Error handling does not leak stack traces/SQL in tested cases — PASS.
- Dependency audit (`npm audit`) — **FAIL (known, documented)**: production high in `react-router` / moderate in `react-router-dom` (fix requires breaking major upgrade); dev-chain advisories also present (vite/esbuild). See BUG_REPORT.

## 7. Performance observations (local)

Local API timings (median, 5 samples, from `api-summary.json`): `/public/meta` 1ms, `/public/home` 3ms, `/public/tests?per_page=24` 2ms, `/public/packages` 1ms, `/public/faqs` 1ms, `/public/categories` 1ms, `/admin/dashboard` 8ms, `/admin/appointments?per_page=20` 2ms, `/admin/payments?per_page=20` 3ms, `/admin/patients?per_page=20` 2ms, `/patient/appointments` 2ms, `/patient/invoices` 2ms. Concurrency: 8 parallel reads returned 200 with no 5xx. Payload sizes bounded (tests page 24 = 11417 bytes; 100 capped to configured limit = 28250 bytes). Basic query-count/index checks passed (no N+1/full-scan signal on checked hot paths).

These are local-dev numbers, not production/load-test guarantees.

## 8. Browser/responsive checks

Playwright Chromium (headless) verified at 1920x1080, 1440x900, 1366x768, 768x1024, 390x844, 375x812 across key public/admin pages: no horizontal overflow, no console errors, no page errors, no failed API 5xx responses observed during the run. Mobile nav drawer opened/navigated/closed. Real mobile-width booking flow (390px) completed for Pay Now simulation.

## 9. Build / regression

- `npm run build` passed after fixes.
- API suite rerun after fixes: 134/135 pass (1 known dependency advisory failure).
- Browser suite rerun after fixes: 26/26 pass.

## 10. Evidence locations

- `QA_TEST_CASES.md` — full case list with actual results.
- `QA_AUDIT_REPORT.md` — phase-1 audit.
- `BUG_REPORT.md` — defects found/fixed/remaining.
- `PAYMENT_SIMULATION_DOCUMENTATION.md` — simulation design and disable instructions.
- `tests/qa/` — executable test scripts.
- `tests/qa/results/` and `tests/qa/artifacts/screens/` — local raw outputs/screenshots (gitignored; regenerate with commands above).
