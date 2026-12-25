# TRACKING COMING SOON — QA Report

**Date:** 26 December 2026
**Environment:** macOS · PHP 8.6.1 (dev server) · MySQL 8.0.46 · Vite 5.4.21 · `agent-browser` 0.27.0
**Change scope:** frontend only (`src/lib/features.js`, `TrackingComingSoon.jsx`, gated `TrackPage`, Services card badge, CSS, `.env.example`). Backend, routes, permissions and database untouched.

## 1. Test setup (data-safe)

- All mutating checks (admin status updates, collector assignment, sample status, new booking checkout) ran on a **cloned scratch database** (`avinya_tracking_qa`) served by a QA API on `:8001` and two QA Vite instances:
  - `http://127.0.0.1:5174` → QA API, flag default (**Coming Soon**), desktop 1440×900 + mobile 390×844.
  - `http://127.0.0.1:5175` → QA API, `VITE_TRACKING_COMING_SOON=false` (**reactivation check**).
- Live DB comparison: after all tests, checksums of `appointments`, `appointment_tests`, `sample_collections`, `reports`, `report_files`, `invoices`, `payments`, `patients` are **IDENTICAL** to the pre-QA baseline; live counts unchanged (tests 70, appointments 41, appointment_tests 50, test_imports 0).
- QA servers stopped and scratch DB dropped after testing.
- Builds: `npm run build` ✅ · `bash deploy/build-hostinger.sh` ✅ (release 2.9 MB, built bundle contains the Coming Soon page).

## 2. Results

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | **Customer tracking URL displays Coming Soon page** | ✅ | `/track` on 5174 (1440px): `h1` = **“Tracking System Coming Soon”**; description = **“We are working on bringing you real-time updates on your diagnostic bookings, home sample collection and report status. Our tracking experience will be available soon.”**; status shown as **Coming Soon** pill in the hero and badge in the panel header. Screenshot `01-track-coming-soon-desktop.png`. |
| 2 | **No tracking form / results / fake data on the Coming Soon page** | ✅ | `#track-ref` / `#track-mobile` absent; `.tracker` and `.timeline` absent; page text contains no dummy booking IDs (`TPL-…` regex → false); **0 requests** to `/public/track` recorded in the browser resource timeline. |
| 3 | **Responsive desktop / tablet / mobile layouts** | ✅ | 1440px: 3-column “What’s coming” cards; 390×844: `scrollWidth == innerWidth == 390` (no horizontal overflow), cards single-column, CTAs full-width, status pill visible. Screenshots `01` (desktop) and `02-track-coming-soon-mobile.png`. |
| 4 | **Brand/design consistency** | ✅ | Reuses `page-hero` gradient hero, container/panel/feature-icon/badge/alert classes and brand palette tokens; matches existing site typography and layout. |
| 5 | **Customer-facing tracking links / nav / footer / cards** | ✅ | Nav **Track** (`/track`), footer **Appointment Tracking** (`/track`), Home CTA **Track Appointment** (`/track`), Services card **Appointment tracking** (now with a “Coming Soon” badge) → `/track`, Book sidebar link, Login link, Contact link, Patient portal “Public appointment tracker” / “Public tracker” → all present and land on the Coming Soon page (clicking Home CTA, header nav and patient portal link all navigated to `/track` with the Coming Soon heading). No broken links or 404s; `/`, `/services`, `/contact`, `/login`, `/faqs`, `/book` load with 0 console errors. |
| 6 | **Tracking APIs continue to work** | ✅ | `GET /api/public/track/TPL-2026-000041?mobile=9000000101` → success, 12 progress steps, status history, 2 tests, sample status; after admin updates the same endpoint returned `sample_collected` / `sample_received` with 4 history rows. |
| 7 | **Admin can still access tracking management** | ✅ | Admin login → `/admin/appointments/42`: 12-step tracker, **Status history** and **Sample tracking** sections visible, status/sample/collector controls present. Screenshot `04-admin-appointment-tracking.png`. |
| 8 | **Admin can update booking and sample statuses** | ✅ | Via the admin UI on clone appointment TPL-2026-000038: status → **Sample Collected**; DB `appointments.status = sample_collected`, `appointment_status_history` rows = 3, tracker still 12 steps, no error alert. Via API: sample status → `received_at_lab` on appointment TPL-2026-000041 updated `sample_collections` and the public tracking API reflected “Received at Lab”. |
| 9 | **Collector assignments continue working** | ✅ | API: assign `staff_id=1` to appointment 42 → status `collection_agent_assigned`, agent “Demo Collector One”. UI: selected “Demo Collector Two” + “Assign agent” on TPL-2026-000038 → status badge “Collection Agent Assigned”, agent shown, DB `collection_agent_id = 2`; sample collection assigned (`staff_id = 2`, `collected`); `/admin/collectors` returns 5 collectors. |
| 10 | **Existing booking records remain unchanged (live)** | ✅ | Live DB untouched — checksums identical for appointments, appointment_tests, sample_collections, reports, report_files, invoices, payments, patients; counts unchanged (41 appointments, 50 appointment_tests, 70 tests). |
| 11 | **Checkout and booking confirmation still work** | ✅ | Patient portal full UI checkout on clone: `/tests` → Add to cart → `/cart` (1 item) → `/book` step 1 → step 2 (date 28 Dec 2026, slot 08:00–09:00, lab visit) → step 3 review → **Confirm booking · ₹450.00** → redirected to `/account/appointments/43`, confirmation banner “Appointment booked successfully! Your reference number is TPL-2026-000042”, 12-step tracker, booking details; DB: new appointment id 43 (`booking_confirmed`, ₹450.00, 1 history row). Screenshot `05-booking-confirmation.png`. |
| 12 | **Patient booking details / report & account pages intact** | ✅ | Patient login (`patient1@demo.avinya.test`): `/account/appointments` lists 8 bookings; `/account/appointments/42` shows 12-step tracker, status history and booking reference; no error alerts. |
| 13 | **Report management operational (API/pages)** | ✅ | Admin appointment detail continues to show report panel/“Upload report” action; patient appointment page shows the “Report is pending…” notice; no report code was modified. |
| 14 | **Reactivation works by configuration only** | ✅ | Second Vite instance with `VITE_TRACKING_COMING_SOON=false` (5175): `/track` shows original **“Track your appointment”** form (`#track-ref`, `#track-mobile`, “Track appointment” button), no Coming Soon content; submitting `TPL-2026-000041` + `9000000101` returned the result panel (ref, 12-step tracker, status badge “Sample Received at Laboratory”, 4 timeline entries, 2 tests). Services page had no Coming Soon badge. Screenshot `03-track-reactivated-flag-off.png`. |
| 15 | **No console errors / unexpected API failures** | ✅ | Browser console had 0 error entries during all public, patient, admin and booking flows; no error alerts rendered. |
| 16 | **Git hygiene** | ✅ | Only the flag, Coming Soon component, gated Track page, Services badge, scoped CSS, `.env.example` and docs/screenshots changed — no backend/DB/admin/unrelated UI changes. |

## 3. Known limitations / notes

- The flag is a **build-time** Vite setting (`VITE_TRACKING_COMING_SOON`); flipping it requires a frontend rebuild + redeploy (documented in `TRACKING_COMING_SOON_IMPLEMENTATION.md` §5). No backend change is required.
- Authenticated patient booking details and admin tracking remain operational; the patient appointment **Appointment progress** tracker is now Coming Soon too (see §5), while booking details, reports and invoices stay unchanged.
- Marketing copy and FAQ content that mention tracking were left untouched (no unrelated UI changes); the public tracking page itself explains that live tracking is not yet available.
- Hostinger production deploy was not performed (no credentials in this session); the release bundle is ready and the change is frontend-only.

## 4. Evidence

- Screenshots (`docs/qa/tracking-coming-soon/`):
  - `01-track-coming-soon-desktop.png`
  - `02-track-coming-soon-mobile.png`
  - `03-track-reactivated-flag-off.png`
  - `04-admin-appointment-tracking.png`
  - `05-booking-confirmation.png`

---

## 5. Extension QA — patient appointment progress tracking (26 Dec 2026)

**Scope:** frontend only (`ProgressComingSoon.jsx`, patient appointment detail/list pages, `.progress-cs-*` CSS). Verified read-only on the local dev site (`:5173` → live API) as patient `patient1@demo.avinya.test` on appointment `TPL-2026-000042`; **no backend/DB changes, no data mutations**.

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | **Appointment detail shows Coming Soon instead of the progress tracker** | ✅ | `/account/appointments/43`: panel header “Appointment progress” + **Coming Soon** badge; `.progress-cs` card with “Appointment progress tracking is coming soon”, **COMING SOON** pill, description and note; **0** `.tracker-step` elements and no `.tracker`; `Status history` panel and `Sample tracking` timeline absent; “Last updated” hidden. Screenshot `docs/qa/progress-coming-soon/01-appointment-progress-coming-soon-desktop.png`. |
| 2 | **Booking details remain available** | ✅ | Same page still shows: booking status badge (“Booking Confirmed”), “Cancel appointment”, Selected tests & packages (prices), Appointment details (date/time/address/contact), Sample collection (reference SMP-2026-000043 + status badge), Report panel, Payment & invoice, expected report availability alert, Contact/Book another appointment. |
| 3 | **Appointments list copy adjusted, links intact** | ✅ | `/account/appointments`: subtitle “View appointment history and manage upcoming bookings.”; 8 rows with status badges; “Public tracker” → `/track` (Coming Soon page). |
| 4 | **Mobile layout (390×844)** | ✅ | No horizontal overflow (`scrollWidth == innerWidth == 390`), Coming Soon card stacks vertically (width 329). Screenshot `02-appointment-progress-coming-soon-mobile.png`. |
| 5 | **Admin tracking untouched** | ✅ | Admin login → `/admin/appointments/43`: 12 `.tracker-step` elements, `.progress-cs` absent, Status history & Sample tracking present. Screenshot `04-admin-tracking-untouched.png`. |
| 6 | **Reactivation by flag only** | ✅ | Second Vite (`:5175`) with `VITE_TRACKING_COMING_SOON=false`: `/account/appointments/43` shows the original 12-step tracker, Status history, Sample tracking and “Last updated”; no Coming Soon text; list subtitle back to original. Screenshot `03-appointment-progress-reactivated-flag-off.png`. |
| 7 | **Console errors** | ✅ | 0 console error entries across the patient detail, list, admin detail and flag-off flows. |

**Screenshots (`docs/qa/progress-coming-soon/`):** `01-appointment-progress-coming-soon-desktop.png`, `02-appointment-progress-coming-soon-mobile.png`, `03-appointment-progress-reactivated-flag-off.png`, `04-admin-tracking-untouched.png`.
