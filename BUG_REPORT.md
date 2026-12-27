# Bug Report

**Project:** Avinya Diagnostics  
**Date:** 2026-12-27  
**Context:** End-to-end QA + payment simulation validation (local)

## Summary

| Severity | Found | Fixed | Remaining | Notes |
|---|---:|---:|---:|---|
| Critical | 0 | 0 | 0 | No critical product defect left open by this QA pass. |
| High | 2 | 1 | 1 | Remaining: upstream dependency advisory requiring breaking upgrade (SEC-17). |
| Medium | 3 | 3 | 0 | Fixed during QA. |
| Low | 2 | 2 | 0 | Fixed during QA. |

## Fixed defects

### BUG-001 (Medium) — Admin/public filter state could re-apply stale query params
- **Area:** `src/pages/public/TestsPage.jsx`, `src/pages/admin/AdminAppointmentsPage.jsx`, `src/pages/admin/AdminPaymentsPage.jsx`
- **Symptom:** Changing a filter immediately after "Clear filters" could rebuild the URL from a stale React Router `searchParams` closure, reintroducing the previous `search`/`category` params (observed during Playwright E2E: category filter produced `?search=...&category=...`).
- **Root cause:** `setParam` constructed new params from the render-time `searchParams` value instead of the latest URL.
- **Fix:** Read current params from `window.location.search` when building the next query in affected admin/public list filters.
- **Verification:** Browser E2E BRW-03 passed (search/category/sort/clear/empty-state). Admin payments filter flow (BRW-20) passed.
- **Status:** Fixed.

### BUG-002 (Medium) — Invalid date input could produce 500 on slot availability
- **Area:** `backend/services/SettingsService.php` (`slotAvailability`)
- **Symptom:** Invalid date like `2026-02-31` could reach date parsing/SQL path as a bad value and produce a server error.
- **Root cause:** Missing strict calendar-date validation.
- **Fix:** Added `isValidDate()` (`Y-m-d` format + `checkdate`) and return 422 "Appointment date is invalid." for invalid dates.
- **Verification:** API suite SEC-12 passed (invalid date returns 422, not 500).
- **Status:** Fixed.

### BUG-003 (Medium) — Blank patient profile fields could be stored as empty strings / invalid date values
- **Area:** `backend/services/PatientService.php`
- **Symptom:** Empty optional profile inputs (e.g. `date_of_birth=''`) could be passed through as empty strings, risking DB errors/inconsistent data.
- **Root cause:** Optional fields were not normalised to `null`.
- **Fix:** Added `nullableString()` / `nullableDate()` and normalised profile fields before insert/update.
- **Verification:** Auth/profile API flows passed; booking/profile regression suite passed.
- **Status:** Fixed.

### BUG-004 (Low) — Router exposed dotfiles / sensitive paths under backend routing
- **Area:** `backend/router.php`, `backend/index.php`
- **Symptom:** Direct requests for dotfiles or sensitive paths could be mishandled by the built-in server router.
- **Root cause:** No explicit deny rule for dotfiles/sensitive segments before static-file serving.
- **Fix:** Router now returns JSON 404 for dotfiles, `..`, and sensitive paths/extensions; `X-Powered-By` removed.
- **Verification:** API suite SEC-13 passed.
- **Status:** Fixed.

### BUG-005 (Low) — Admin test creation forced selling amount to 0 when pricing incomplete
- **Area:** `backend/services/TestService.php` (`pricingInputFromRequest`)
- **Symptom:** Creating a test without net/markup could store selling price as 0.00 instead of leaving pricing incomplete.
- **Root cause:** Falsy check treated missing selling amount as 0.
- **Fix:** Only auto-calculate selling amount when net/markup are provided; otherwise keep selling amount null/missing so pricing remains incomplete.
- **Verification:** API suite ADM-23 passed (test without pricing is created with `pricing_complete=false` and no forced zero-priced selling amount).
- **Status:** Fixed.

### BUG-006 (High, fixed during QA) — Simulated card/online payments not end-to-end representable
- **Area:** Payment flow (`backend/helpers/Constants.php`, `PaymentService.php`, `AppointmentService.php`, `PublicController.php`, frontend booking/admin/payment UI, DB enums)
- **Symptom:** Only `cash/online/pay_at_lab` existed; there was no explicit COD/Card simulation model, no SIM reference/notes, and no production safety guard.
- **Root cause:** Payment model was a simple pending/paid stub, not a QA simulation workflow.
- **Fix:** Implemented `PaymentService` simulation mode with production guard; added `cod/card/online` support; SIM references/notes; DB migration; frontend/admin display; idempotency unique key on `payments.appointment_id`.
- **Verification:** Browser E2E BRW-09/10/11/12/13/18/19/20/14 passed; API booking/payment/admin suites passed; production guard confirmed.
- **Status:** Fixed.

## Remaining / open issues

### BUG-007 (High, remaining) — Production dependency advisory (react-router/react-router-dom)
- **Area:** `package.json` / npm dependency tree
- **Symptom:** `npm audit --omit=dev` reports 1 high (`react-router`), 1 moderate (`react-router-dom`); full audit also reports dev-chain moderate/high/critical issues in `esbuild`/`vite` (fix requires breaking Vite major).
- **Risk:** Known upstream advisories in routing/dev tooling. No exploit reproduced in this QA run.
- **Why not fixed now:** `npm audit fix --force` would install breaking major versions (react-router-dom 7.x line change / Vite major) and could regress routing/build behaviour. Requires a planned dependency upgrade + regression pass.
- **Evidence:** API suite SEC-17 failed with this advisory (expected/documented).
- **Status:** Open / accepted risk for this QA pass.

## Blocked / not executable

| ID | Area | Reason | Status |
|---|---|---|---|
| BLK-001 | Real payment gateway (card/UPI/netbanking capture) | No live gateway is integrated by design; user requested simulation mode. | BLOCKED (by design) |
| BLK-002 | Production deployment/push | Explicitly forbidden without authorization. | BLOCKED (process) |
| BLK-003 | Real SMS/WhatsApp/email delivery | Not configured in local environment / not part of this flow. | BLOCKED (environment) |

## Evidence

- API: `tests/qa/results/api-results.json` / `api-summary.json` (local, gitignored) — 135 cases, 134 pass, 1 fail, 0 blocked.
- Browser: `tests/qa/results/browser-results.json` (local, gitignored) — 26 cases, 26 pass.
- Screenshots: `tests/qa/artifacts/screens/` (local, gitignored).
