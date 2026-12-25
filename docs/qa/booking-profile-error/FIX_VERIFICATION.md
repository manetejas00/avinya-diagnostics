# FIX VERIFICATION — "Patient profile not found for this account."

**Date:** 2026-12-26 IST · **Status:** VERIFIED (browser + API + DB + production build + independent review)

## Root cause (confirmed in QA_REPORT.md, api-qa-report.md, code-review.md)
`DEMO_DATA_CLEANUP.md` removed all 22 demo patient profiles while keeping 20 demo patient logins. Login returned HTTP 200 with `patient_id: null`, while `PatientController::context()` → `PatientService::getByUserId()` returned 404 on every profile-scoped `/patient/*` endpoint; `/book` ignored the failed profile fetch and surfaced the raw 404 three times only on final **Confirm booking**.

## Changes implemented
- `backend/services/PatientService.php:7-76` — added `findByUserId()` and transactional, idempotent, audit-logged `ensureByUserId()`; derives only `full_name`, `mobile`, `email` from active non-deleted `patient`-role `users` rows; catches unique-key race (`23000`/`1062`) and returns the winner's row; `getByUserId()` keeps the original 404 for unrecoverable cases.
- `backend/controllers/PatientController.php:11` — `context()` calls `ensureByUserId()`.
- `src/pages/public/BookAppointmentPage.jsx:18,64,239-258,307-311,789-798` — displays missing-profile 404 once with actionable copy using `BRAND.phone`, suppresses duplicate toast, removes misleading sidebar claim when profile unavailable.
- Independent review `REV-AVINYA-BOOKING-06` (`senior-engineering-reviewer`): **APPROVE**, no CRITICAL/HIGH defects, no security bypass or brand violation; MEDIUM race gap fixed pre-push.

## Verification evidence
| Check | Result |
|---|---|
| `php -l` on both PHP files; `npm run build` | PASS (no syntax errors; Vite build clean) |
| Login `patient1@demo.avinya.test`, `GET /patient/profile` | 200, account-derived profile id 24, audit `patient.profile_provisioned` |
| `GET /patient/appointments`, `/family-members`, `/invoices`, `/notifications` | 200 for patient; `GET /patient/profile` for staff → 403 |
| `POST /patient/appointments {}` | 422 field validation (profile 404 resolved; no booking created) |
| 5 concurrent `GET /patient/profile` for `patient3@demo.avinya.test` | 5×200, exactly 1 profile (id 26), 1 audit entry |
| Real account user 33 → patient 21 | Untouched (fast read-only path) |
| **Staging browser E2E** on `https://ethernet-guests-geographic-montreal.trycloudflare.com` with `patient2@demo.avinya.test` | Login → `/book?test=11` → profile auto-provisioned (Demo Patient 02 / 9000000102) → date 31 Dec 2026, slot 08:00–09:00, Lab visit, Pay at Lab → **Confirm booking** → `/account/appointments/44`, `TPL-2026-000043`, "Appointment booked successfully!", 0 console errors; screenshot `06-staging-booking-confirmed.png` |
| Post-verification cleanup | Test appointment 44 and child rows deleted in a transaction; `appointments=0` restored; provisioned account-derived profiles retained |

## Residual notes
- Provisioning occurs lazily on first authenticated `/patient/*` request; `/auth/me` and login payload may report `patient_id: null` until then (no frontend consumer of `patient_id` in patient/booking code).
- Notification endpoints still key off `user_id` only (pre-existing inconsistency, not a defect).
- Hostinger GitHub Actions staging (`STAGING_ENABLED` / secrets) is not configured in this environment; live staging checked here is the documented Cloudflare quick tunnel pointing to the dev stack.
