# QA-AVINYA-BOOKING-02 — API functional verification: "Patient profile not found for this account."

**Date:** 2026-12-26 IST  
**Status:** VERIFIED (static analysis by `api-functional-tester`, runtime curl + MySQL executed by `website-cto` after subagent tooling constraint)  
**Environment:** `http://127.0.0.1:5173/api` → PHP 8.6.1 dev API on `127.0.0.1:8000`, MySQL `avinya_diagnostics`.

## Live DB evidence (read-only SELECT)

| Query result | Value |
|---|---:|
| `patient`-role active users with **no** `patients` row | **20** (ids 13–32, `patient1..20@demo.avinya.test`, `is_demo = 1`) |
| `patients` rows (`deleted_at IS NULL`) | **1** (id 21 → user 33 `manetejas00@gmail.com`, Tejas Mane) |
| `faqs` rows | 14 (note: DB has evolved since `DEMO_DATA_CLEANUP.md`, which recorded 0) |

## Runtime API evidence (single `patient1@demo.avinya.test` login, `Demo@1234`)

| Request | HTTP | Response (excerpt) |
|---|---:|---|
| `POST /api/auth/login` | 200 | `"Signed in successfully."`, `user.patient_id: null`, valid bearer token |
| `GET /api/auth/me` | 200 | `patient_id: null` |
| `GET /api/patient/profile` | **404** | `{"success":false,"message":"Patient profile not found for this account."}` |
| `GET /api/patient/appointments` | **404** | `{"success":false,"message":"Patient profile not found for this account."}` |
| `POST /api/patient/appointments` with `{}` | **404** | `{"success":false,"message":"Patient profile not found for this account."}` |
| `GET /api/patient/notifications` | 200 | `{"items":[],"unread_count":0}` |
| `GET /api/public/tests`, `/api/public/time-slots` | 200 | healthy (60 active tests, 6 slots) |

## Code-verified root cause

- `PatientController::context()` (`backend/controllers/PatientController.php:8-13`) calls `PatientService::getByUserId()`.
- `PatientService::getByUserId()` (`backend/services/PatientService.php:7-17`) throws `HttpException('Patient profile not found for this account.', 404)` when no non-deleted `patients` row exists for `user_id`.
- `PatientController::appointmentStore()` (`:128-136`) calls `context()` **before** rate limiting, body parsing, and `AppointmentService::create()`; `patient_id` is server-derived from `$patient['id']` (`:133`), so there is no security bypass and no booking can be created without a profile.
- `AuthController::userPayload()` (`backend/controllers/AuthController.php:25-30`) returns `patient_id: null` on login while still issuing a valid token; `Auth::resolve()` validates token/role only.
- `AuthController::register()` (`:62-83`) atomically creates the `users` row and `PatientService::create(..., $userId)` — normal self-registration always produces a profile.
- Notification endpoints (`PatientController.php:194-226`) use `Auth::requireRole(['patient'])` and `user_id` only, so they succeed for profile-less accounts.

## Findings

- **HIGH:** Login succeeds with `patient_id: null`, but every profile-scoped `/patient/*` endpoint returns 404; the booking flow discovers this only on final submit.
- **MEDIUM:** Inconsistent guard policy between notification endpoints (succeed) and all other patient endpoints (404).
- **No security bypass:** profile creation is server-derived; booking creation cannot succeed without a `patients` row.

## Corroborating evidence

`docs/qa/demo-cleanup/01-demo-patient-login-after-cleanup.png` shows the same 404 message in the UI for `patient1@demo.avinya.test`; `DEMO_DATA_CLEANUP.md:31,48,50,57,61,86` documents the intentional removal of 22 demo patient profiles while retaining all 38 login accounts.
