# TRACKING COMING SOON — Implementation

**Date:** 26 December 2026
**Goal:** Temporarily show a professional **“Tracking System Coming Soon”** experience to customers while keeping the entire existing tracking implementation (frontend interface, route, APIs, admin tracking, database structures) intact and restorable by a single configuration change.

**Nature of the change:** customer-facing visibility only. No backend code, API route, permission, database table, migration or booking/sample/report workflow was modified or removed.

---

## 1. Feature flag (single source of truth)

New file **`src/lib/features.js`**:

```js
export const TRACKING_COMING_SOON = readFlag(import.meta.env.VITE_TRACKING_COMING_SOON, true);
```

| Flag value | Customer experience at `/track` |
|---|---|
| `true` (**default**, also used when the env var is unset) | Polished “Tracking System Coming Soon” page |
| `false` (`VITE_TRACKING_COMING_SOON=false`) | Original tracking lookup + progress interface (unchanged code) |

- `.env.example` documents `VITE_TRACKING_COMING_SOON=true` with the reactivation instructions.
- The flag is build-time (Vite); changing it requires a frontend rebuild + redeploy.
- No other tracking logic is duplicated — the original page component is reused verbatim when the flag is off.

## 2. Customer-facing changes

### 2.1 New page component: `src/components/common/TrackingComingSoon.jsx`
Uses the existing Avinya Diagnostics design system (`page-hero`, `container narrow`, `panel`, `badge`, `alert`, `feature-icon`, brand CSS variables, lucide icons) and shows exactly:

- **Heading:** `Tracking System Coming Soon`
- **Description:** “We are working on bringing you real-time updates on your diagnostic bookings, home sample collection and report status. Our tracking experience will be available soon.”
- **Status:** `Coming Soon` — shown both as a status pill in the hero and as a badge in the panel header.

Additional honest content (no tracking results, no dummy booking IDs, no sample status updates, no progress indicators):
- “What’s coming” — three informational cards describing what the tracking experience *will* cover (diagnostic bookings, home sample collection, report status).
- An info note stating live tracking is not available yet and this page will be updated when ready.
- “While you wait” — working links to **Book a Test** (`/book`), **Explore Tests** (`/tests`), **Contact Us** (`/contact`) and the existing laboratory phone number (`tel:` link from `BRAND.phone`).

Responsive: single-column cards, full-width buttons and stacked layout under 640px; verified at 1440px and 390px.

### 2.2 `/track` route — `src/pages/public/TrackPage.jsx`
- The original tracking page implementation is preserved **unchanged** as the named export `TrackLookupInterface` (lookup form, `GET /public/track/{ref}` call, `ProgressTracker`, status history, tests, report note — all intact).
- New default export `TrackPage` is the only gate:

```jsx
export default function TrackPage() {
  if (TRACKING_COMING_SOON) return <TrackingComingSoon />;
  return <TrackLookupInterface />;
}
```

- Route `/track` in `src/App.jsx` is untouched — the URL keeps working and shows the Coming Soon page while the flag is on.

### 2.3 Services page — `src/pages/public/ServicesPage.jsx`
- The “Appointment tracking” service card (which links to `/track`) shows a small **Coming Soon** badge next to its title while the flag is on. Its link still points to `/track` (Coming Soon page). With the flag off the card is identical to before.

### 2.4 Customer-facing tracking entry points (inventory — all preserved, none broken)

Every customer-facing tracking link continues to exist and now lands on the Coming Soon page while the flag is on:

| Location | Element | Target |
|---|---|---|
| `src/layouts/PublicLayout.jsx` | Header nav item **Track** (desktop + mobile menu) | `/track` |
| `src/layouts/PublicLayout.jsx` | Footer “Patient Services → **Appointment Tracking**” | `/track` |
| `src/pages/public/HomePage.jsx` | CTA band button **Track Appointment** | `/track` |
| `src/pages/public/ServicesPage.jsx` | Service card **Appointment tracking** (now with Coming Soon badge) / CTA “Track appointment” | `/track` |
| `src/pages/public/BookAppointmentPage.jsx` | Sidebar “Already booked? **Track an appointment**” | `/track` |
| `src/pages/public/LoginPage.jsx` | “Need to track without an account? **Track an appointment**” | `/track` |
| `src/pages/public/ContactPage.jsx` | “Track an appointment → **Use the tracker**” | `/track` |
| `src/layouts/PatientLayout.jsx` | Top bar “**Public appointment tracker** →” | `/track` |
| `src/pages/patient/PatientAppointmentsPage.jsx` | Header button **Public tracker** | `/track` |

No 404s or broken links: all routes remain registered; the backend tracking API is untouched.

### 2.5 Deliberately unchanged customer-facing areas
- **Authenticated patient account booking details** (`/account/appointments/:id`, `ProgressTracker`, status history, sample tracking) — this is the patient’s booking history / confirmation and is explicitly required to keep working (“Do not break booking confirmation, booking details…”). No public tracking lookup is exposed there beyond the real, authenticated booking data.
- **Public APIs** — including `GET /api/public/track/{ref}` — remain live and unchanged (verified in QA).
- **Admin tracking & booking management** — appointments list/detail, status updates, collector assignment, sample tracking, reports, PDF receipts — untouched.
- Website marketing copy / FAQ content — untouched (no unrelated UI changes).

## 3. Preserved tracking implementation (nothing deleted)

**Frontend**
- `src/pages/public/TrackPage.jsx` → original lookup + result + `ProgressTracker` + status history + test list logic preserved as `TrackLookupInterface`.
- `src/components/common/ProgressTracker.jsx` (12-stage tracker) — unchanged, still used by admin & patient pages and by the original Track page.
- `src/App.jsx` route `/track` — unchanged.
- All existing customer links/buttons above — unchanged.

**Backend (no files modified)**
- Public tracking: `GET /api/public/track/{ref}?mobile=…` (`PublicController::track`, `AppointmentService` tracking projection).
- Admin appointments & tracking: `GET/PUT /api/admin/appointments/{id}`, `POST /api/admin/appointments/{id}/status`, `/reschedule`, `/assign-agent`, `/cancel`, `/receipt`; `GET /api/admin/appointments`; `GET /api/admin/collectors`.
- Samples: `GET /api/admin/samples`, `GET /api/admin/samples/{id}`, `POST /api/admin/samples/{id}/assign`, `POST /api/admin/samples/{id}/status` (incl. handover fields).
- Collector workflow endpoints, CRM appointment creation, patient appointment/report endpoints — untouched.
- Services: `AppointmentService`, `SampleService`, `ReportService`, `SettingsService`, `Collector`/staff logic — untouched.
- Permissions / role-based access control — untouched.

**Database (no migration, no schema/data change)**
- Tables unchanged: `appointments`, `appointment_status_history`, `appointment_tests`, `sample_collections`, `sample_tracking`, `laboratory_samples`, `collection_staff`, `reports`, `report_files`, `payments`, `invoices`, `test_series`/`time_slots`, etc.
- Existing bookings, customers, status history, timestamps, report-ready / report-delivered data — untouched.

## 4. Files changed / added

**Added**
- `src/lib/features.js` — centralized `TRACKING_COMING_SOON` flag.
- `src/components/common/TrackingComingSoon.jsx` — customer Coming Soon page.
- `TRACKING_COMING_SOON_IMPLEMENTATION.md`, `TRACKING_COMING_SOON_QA_REPORT.md`; screenshots `docs/qa/tracking-coming-soon/`.

**Modified**
- `src/pages/public/TrackPage.jsx` — wrap original interface behind the flag (original code preserved).
- `src/pages/public/ServicesPage.jsx` — conditional “Coming Soon” badge on the Appointment tracking card.
- `src/styles/extra.css` — scoped `.tracking-cs-*` styles + mobile rules.
- `.env.example` — documents `VITE_TRACKING_COMING_SOON=true` and how to restore.

No backend, database, route-table (`App.jsx`), permission or admin file was changed.

## 5. How to reactivate the customer tracking interface

**Option A — environment variable (recommended)**
1. In the `.env` used for the frontend build, set `VITE_TRACKING_COMING_SOON=false`.
2. Rebuild: `npm run build` (or `bash deploy/build-hostinger.sh` for the Hostinger release).
3. Redeploy the frontend (`hostinger-release/public_html`).
4. Open `/track` — the original “Track your appointment” lookup form is back and calls the unchanged `/api/public/track/{ref}` API. No backend or database change is needed.

**Option B — code default**
- Change the fallback in `src/lib/features.js`: `readFlag(import.meta.env.VITE_TRACKING_COMING_SOON, false)` and rebuild/redeploy.

**To return to Coming Soon later:** set the variable back to `true` (or remove it, since `true` is the default) and rebuild/redeploy.

## 6. Deployment notes

- Frontend-only change; no PHP/API or migration to deploy (the existing Hostinger release script copies the freshly built `dist` — verified: `hostinger-release/public_html/assets/index-*.js` contains the Coming Soon page).
- If the live site is served from an older build, redeploy the frontend build to publish the Coming Soon page.

---

## 7. Extension — patient appointment progress tracking (26 Dec 2026)

The patient portal's **Appointment progress** tracking display now also shows a polished Coming Soon experience, using the same `TRACKING_COMING_SOON` flag (no new flag, no backend/DB changes).

**New component:** `src/components/common/ProgressComingSoon.jsx` — brand-consistent inline card (icon, **Coming Soon** pill, heading “Appointment progress tracking is coming soon”, the same tracking description, and a note that booking details / report / invoice remain available). It renders no steps, statuses or progress indicators.

**Patient appointment detail (`src/pages/patient/PatientAppointmentDetailPage.jsx`):** when `TRACKING_COMING_SOON` is on:
- The **Appointment progress** panel shows the `ProgressComingSoon` card instead of `ProgressTracker`; the panel header shows a **Coming Soon** badge instead of “Last updated”. (For cancelled bookings the cancellation reason alert is still shown.)
- The **Expected report availability** info alert remains visible (useful booking info, not a progress indicator).
- The **Status history** timeline panel and the **Sample tracking** timeline inside the Sample collection panel are hidden.
- The “Appointment booked successfully” banner text changes from “You can follow its progress below.” to “Your booking details are below.”
- Everything else stays: booking status badge in the page header, selected tests & prices, appointment details, sample collection reference/details & status badge, report panel/download, payment & invoice, cancel appointment.
- The original `ProgressTracker` code and all data (status history, sample tracking, progress steps) remain intact and are rendered again when the flag is off.

**Patient appointments list (`src/pages/patient/PatientAppointmentsPage.jsx`):** subtitle reads “View appointment history and manage upcoming bookings.” while the flag is on (original wording returns with the flag off). Booking status badges and the “Public tracker” link (→ `/track` Coming Soon) are unchanged.

**Unchanged:** Admin appointment detail (`AdminAppointmentDetailPage`) still shows the full 12-step tracker, Status history, Sample tracking and all controls; APIs, database, routes and permissions untouched.

**Reactivation:** same as §5 — set `VITE_TRACKING_COMING_SOON=false`, rebuild/redeploy the frontend; the original appointment progress tracker, status history and sample tracking return without any other change.

**Files touched for this extension:** `src/components/common/ProgressComingSoon.jsx` (new), `src/pages/patient/PatientAppointmentDetailPage.jsx`, `src/pages/patient/PatientAppointmentsPage.jsx`, `src/styles/extra.css` (`.progress-cs-*`), docs + screenshots (`docs/qa/progress-coming-soon/`).
