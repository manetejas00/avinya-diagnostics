# QA-AVINYA-BOOKING-01 — Browser functional reproduction: "Patient profile not found for this account."

> Historical report: the contact number mentioned below was the prior confirmed value at the time of this report. On 2026-12-27 the owner approved **7447441116** for Avinya Diagnostics; use the current brand source for present-day contact details. Captured browser snapshots remain historical evidence.

**Agent:** `functional-testing-engineer` (Department 22 — Quality Assurance)
**Date:** 2026-12-26 IST
**Status:** REPRODUCED (evidence-backed; no source/DB edits)
**Environment:** `http://127.0.0.1:5173` (Vite 5.4.21) → `/api` proxy → PHP API `127.0.0.1:8000`, MySQL `avinya_diagnostics`; `agent-browser` 0.27.0 (HeadlessChrome 159), viewport 1440×900.
**Severity:** **HIGH** (conversion-blocking for demo patient logins; no data loss, no security bypass, real patient account unaffected).

## 1. Reproduction steps (deterministic)

1. Start with no auth token / no cart (`localStorage` cleared). Open `http://127.0.0.1:5173/login`.
2. Sign in as `patient1@demo.avinya.test` / `Demo@1234` → login returns HTTP 200, valid bearer token, lands on `/account` ("Welcome, Demo"); "Recent appointments" shows `Could not load data / Patient profile not found for this account.`
3. Open `http://127.0.0.1:5173/book?test=11` (Anti CCP (Cyclic Citrullinated Peptide) Antibody, ₹815.85). Toast: `Anti CCP (Cyclic Citrullinated Peptide) Antibody added to your cart.` Sidebar Patient = `Name —`, `Mobile —`, `Email —`, with hint `Using the details saved in your patient profile. Update them from your profile page.`
4. Step 1 → click **Next: Date, Slot & Collection**; choose date `28 Dec 2026`, **Lab visit** (default), slot `08:00 AM - 09:00 AM` (4 of 4 left); click **Next: Payment & Review**.
5. Step 3 **Payment & confirm** review shows `Patient —`, `Collection date 28 Dec 2026`, `Time slot 08:00 AM - 09:00 AM`, `Collection method Lab visit`; sidebar Patient still `— / — / —`; **Confirm booking · ₹815.85** remains enabled.
6. Click **Confirm booking** → `POST /api/patient/appointments` → **404**; page stays on step 3.

## 2. Exact UI / network / console observations on step 3 submit

| Check | Observed |
|---|---|
| Inline alert #1 (top of main column, `.alert[role=alert]`) | `Patient profile not found for this account.` (`BookAppointmentPage.jsx:299-303`, `formError`) |
| Inline alert #2 (inside step-3 panel, `.alert-error.mt-2`) | `Patient profile not found for this account.` (`BookAppointmentPage.jsx:712`, `formError` rendered a second time) |
| Toast (`react-hot-toast`, `toast.error`) | `Patient profile not found for this account.` (`BookAppointmentPage.jsx:250`) |
| Patient summary fields | Review `Patient: —`; sidebar `Name —`, `Mobile —`, `Email —`; sidebar hint falsely says details come from saved patient profile |
| `GET /api/patient/profile` | **404 Not Found** `{"success":false,"message":"Patient profile not found for this account."}` (called twice on mount by React StrictMode; error discarded by `useApi` in `BookAppointmentPage.jsx:63`) |
| `GET /api/patient/appointments` (and `?per_page=100`) | **404 Not Found** `{"success":false,"message":"Patient profile not found for this account."}` |
| `POST /api/patient/appointments` | **404 Not Found** `{"success":false,"message":"Patient profile not found for this account."}`; request body `{"appointment_date":"2026-12-28","time_slot_id":1,"collection_method":"lab_visit","payment_method":"pay_at_lab","test_ids":[11],"package_ids":[]}`; no step redirect (`getFieldErrors` = `{}`) |
| Console errors / uncaught page errors | **0** console error entries, **0** page errors (only Vite dev/info messages) |
| DB after reproduction | `appointments=0`, `appointment_tests=0`, `appointment_status_history=0`, `sample_collections=0`, `invoices=0`, `payments=0`, `patients=1`; `audit_logs` +3 `auth.login` rows only (12 → 15). **No appointment row created.** |

## 3. `/account/profile` and other patient routes (profileless account)

- `/account/profile`: renders `Could not load data` + `Patient profile not found for this account.` + futile **Try again** button (`PatientProfilePage.jsx:23,121-123`; `States.jsx:23-37`). `GET /api/patient/profile` → 404 (twice, StrictMode). The Change password form is hidden because the entire page is gated on profile load, even though `/auth/change-password` does not need a profile. Screenshot `01-account-profile-profileless.png`.
- `/account/appointments`, `/account/family`, `/account/reports`, `/account/invoices` and `/account` Recent appointments: identical `Could not load data / Patient profile not found for this account.` state with 404 from the corresponding `/patient/*` endpoints (`appointments`, `family-members`, `reports`, `invoices`, `payments`). `/account/notifications` works (200 `{"items":[],"unread_count":0}`) because `PatientController::notifications()` keys off `user_id`.
- 0 console errors across all patient pages.

## 4. Comparison with the real account (`manetejas00@gmail.com`)

- Password for this account is **not present in any reviewed documentation**; no login attempt or brute force was made. Comparison is via read-only DB + code evidence:
- `users` id 33 `manetejas00@gmail.com` (Tejas Mane, `is_demo=0`, `status=active`) has exactly one linked `patients` row: id 21 (mobile `8446129264`, email `manetejas00@gmail.com`). `users` id 13 (`patient1@demo.avinya.test`, `is_demo=1`) has `patient_id = NULL`; all 20 demo patient logins (ids 13–32) have no profile, while `patients` count = 1.
- `PatientController::context()` (`backend/controllers/PatientController.php:8-13`) → `PatientService::getByUserId()` (`backend/services/PatientService.php:7-17`) throws the 404 only when no non-deleted `patients` row matches `user_id`. Therefore user 33 resolves successfully for `/patient/profile`, `/patient/appointments` and `POST /patient/appointments`; `DEMO_DATA_CLEANUP.md:50,61,86` independently confirms the real account keeps its profile and working portal.

## 5. Severity & related defects

**Rating: HIGH.** The defect blocks the entire primary conversion journey (booking confirmation) and every profile-scoped patient route for all 20 retained demo patient logins, with a confusing backend message surfaced only at final submit. It is not CRITICAL because: `DEMO_DATA_CLEANUP.md:5,31,48,61` shows this state is an intentional consequence of removing demo profiles while keeping login accounts; the real customer account is unaffected; no security bypass exists (`patient_id` is server-derived at `PatientController.php:133` and `context()` aborts before `AppointmentService::create()`); no data corruption or booking rows are created.

Related defects (all reproducible with the same account):
1. **HIGH** — Booking flow lets a profileless user complete steps 1–3 and leaves **Confirm booking** enabled, failing only at submit (`BookAppointmentPage.jsx:63,107-119,653-738`); `useApi('/patient/profile')` error is discarded and `user.patient_id` from `AuthContext.jsx` is never checked.
2. **MEDIUM** — Misleading/duplicated error presentation: same backend string shown twice inline plus a toast, with no recovery guidance (`BookAppointmentPage.jsx:241,250,299-303,712`); sidebar claims profile details are in use when they are all `—` (`:776-785`).
3. **MEDIUM** — All `/account/*` profile-scoped pages display a generic `Could not load data` + futile **Try again** for a deterministic missing-profile 404 (`States.jsx:23-37`); `/account/profile` also hides Change password unnecessarily (`PatientProfilePage.jsx:121-123,195-225`).
4. **LOW** — Inconsistent guard policy: `/patient/notifications` succeeds (user-id scoped) while all other `/patient/*` endpoints 404 (`PatientController.php:194-226` vs `:8-13`).

## 6. Evidence files (`docs/qa/booking-profile-error/`)

- Screenshots: `01-account-profile-profileless.png`, `02-book-step1-profileless.png`, `03-book-step2-profileless.png`, `04-book-step3-before-confirm.png`, `05-book-step3-error.png` (toast + both inline alerts visible).
- Raw captures: `browser-toast-and-alerts.json`, `browser-fetch-api-responses.json`, `browser-network-post-appointments.json`, `browser-step3-snapshot.txt`, `browser-step3-error-snapshot.txt`, `booking-profile-error.har`, `api-01-login.txt`, `api-02-patient-profile.txt`, `api-02-patient-appointments.txt`, `api-03-post-appointments.txt` (all bearer tokens redacted).
- Corroborating sibling reports: `api-qa-report.md`, `code-review.md`; prior screenshot `docs/qa/demo-cleanup/01-demo-patient-login-after-cleanup.png`.

## 7. Untested / assumptions

- Untested: live login and full booking as `manetejas00@gmail.com` (password unavailable in docs; no brute force attempted); home-collection branch of step 2/3 for a profileless account; mobile viewport for this specific error.
- Assumptions: local dev DB state as observed on 2026-12-26; `agent-browser` mouse clicks did not trigger React onClick on the scrolled step-2 button, so DOM `.click()` was used to advance to step 3 and to submit (tooling quirk, not an app defect — identical POST/404 reproduced via curl). `DEMO_DATA_CLEANUP.md:57` recorded `faqs 0`, while the live DB now has 14 FAQ rows (unrelated post-cleanup change observed by sibling QA).
- Recommended next action: implement the minimal frontend guard using existing `user.patient_id` (`PatientLayout.jsx` + `BookAppointmentPage.jsx`), disable Confirm booking and show one actionable "no patient profile linked to this sign-in" state with sign-out/another-account guidance and confirmed contact `7447441116`; decouple Change password from profile fetch; deduplicate error display. No DB restoration of demo profiles required.
