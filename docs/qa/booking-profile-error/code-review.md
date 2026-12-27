# QA-AVINYA-BOOKING-03 — Frontend root-cause review: "Patient profile not found for this account."

> Historical review: contact references below reflect the prior approved value at review time. On 2026-12-27 the owner approved **7447441116** for Avinya Diagnostics. Do not treat this historical report as current contact guidance.

**Agent:** `frontend-code-reviewer` (Department 07) · **Status:** Completed (static review, persisted by `website-cto`)  
**Severity:** **HIGH** (not CRITICAL — no data loss/security breach; real account `patients` id 21 / user 33 unaffected).

## Root cause lifecycle

1. `AuthController.php:7-32,25-30` supplies `patient_id: null` for patient-role users without a `patients` row; login still returns 200 + valid token (`AuthController.php:95-133`).
2. `AuthContext.jsx:10-31,81-95` exposes `user` including `patient_id`, but patient/booking code never consumes it.
3. Route guards `App.jsx:80-96,122-138` and `RequireAuth.jsx:19-44` check authentication/role/permission only — no profile check.
4. `BookAppointmentPage.jsx:63` calls `useApi('/patient/profile')` and discards its `error` (`useApi.js:23-30`).
5. Prefill (`BookAppointmentPage.jsx:107-119`) silently no-ops; steps 1–2 validate cart/date/slot/address only (`:162-202`); default method `lab_visit` (`:51`) avoids contact fields.
6. Step 3 (`:653-738`) shows neutral `—` placeholders and leaves **Confirm booking** enabled (`:732-734`).
7. `submitBooking` (`:204-254`) POSTs `/patient/appointments` → `PatientController::appointmentStore()` (`:128-136`) → `context()` (`:8-13`) → `PatientService::getByUserId()` (`PatientService.php:7-17`) throws 404 `'Patient profile not found for this account.'` at `:14`.
8. Catch block (`BookAppointmentPage.jsx:238-250`) displays `getErrorMessage()` verbatim **twice inline** (`:299-303`, `:712`) plus `toast.error` (`:250`); `getFieldErrors` returns `{}`, so no step redirect occurs.

## Misleading UI / recovery gaps

- `BookAppointmentPage.jsx:782-785`: sidebar claims *"Using the details saved in your patient profile. Update them from your profile page"* — false; `/account/profile` shows the same 404.
- `States.jsx:23-37`: `ErrorState` labels a deterministic 404 as *"Could not load data"* with a futile *"Try again"* button.
- `PatientProfilePage.jsx:121-123`: whole page gated on profile fetch, hiding the Change password panel (`:195-225`) even though `/auth/change-password` does not require a patient profile.
- `PatientOverviewPage.jsx:66-94,138`: zero stats next to a 404 error card in Recent appointments; misleading.
- All `/account/*` profile-scoped pages show `ErrorState` + Try again; `/account/notifications` works (`PatientController.php:194-226` keys off `user_id`).

## Ranked remediation options

1. **Recommended (minimal, preserves demo cleanup):** guard via existing `user.patient_id` in `PatientLayout.jsx` and `BookAppointmentPage.jsx` (before step 3 / inside `submitBooking`); show one clear "no patient profile linked to this sign-in" state with **Sign out / use another account** and confirmed contact `7447441116`; disable Confirm booking; decouple Change password from profile fetch; handle late 404 defensively without triple display. No DB/backend changes; demo profiles remain deleted.
2. **Option 1 + structured backend error code** (`PATIENT_PROFILE_MISSING`) so `States.jsx` can distinguish deterministic missing profile from transient load failures across all patient routes; requires `/patient/*` regression sweep.
3. **Explicit audited profile onboarding/linking** for non-demo (`is_demo = 0`) accounts only; product decision + privacy/data-integrity work.
4. **Not recommended:** restoring demo profiles or disabling demo patient logins (contradicts `DEMO_DATA_CLEANUP.md:5,31,48,61,86-87`).

**Brand rules:** use only confirmed contact `7447441116` (never WhatsApp label), official Instagram `@avinya.diagnostics` and Facebook link; no invented email/address/services/prices/claims; keep separate from Avinya Care Foundation.

## Evidence
`src/pages/public/BookAppointmentPage.jsx:51,58,62-63,107-119,162-202,204-254,299-303,653-738,712,732-734,776-791`; `src/pages/patient/PatientProfilePage.jsx:23,32-46,121-123,195-225`; `src/hooks/useApi.js:8-44`; `src/lib/api.js:18-39`; `src/context/AuthContext.jsx:10-31,81-95`; `src/components/common/States.jsx:23-37`; `src/App.jsx:80-96,122-138`; `src/components/common/RequireAuth.jsx:19-44`; `src/layouts/PatientLayout.jsx:7-15,42,54`; `src/pages/patient/PatientOverviewPage.jsx:13-15,66-94,138`; `src/lib/brand.js:5`; `backend/controllers/{AuthController,PatientController}.php`; `backend/services/PatientService.php:7-17`; `backend/helpers/Response.php:39-49`; `DEMO_DATA_CLEANUP.md`.

**LOW hygiene finding:** raw bearer token in `docs/qa/booking-profile-error/api-01-login.txt` — redact in QA artifacts.
