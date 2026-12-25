# PROJECT AUDIT — Avinya Diagnostics

**Audit date:** 25 December 2026 (Asia/Kolkata)
**Repository:** `avinya-diagnostics` · branch `main` at `34bae37` (clean working tree)
**Scope:** Pre-implementation audit for pricing management, home sample collection, hero redesign and QA.
**Related:** `IMPLEMENTATION_PLAN.md`, `SKILLS_AUDIT.md`, `HERO_SECTION_AUDIT.md`, `docs/archive/` (previous transformation audit and QA report)

---

## 1. Stack as actually built (vs brief assumptions)

| Area | Brief assumes | Actual in repo |
|---|---|---|
| Backend | Laravel | **Hand-rolled Core PHP 8 + PDO** — `backend/index.php` → `backend/routes/api.php` → controllers → services → `Database` (raw PDO, MySQL only). No Composer, no ORM, no framework migrations. Decision: keep it. |
| Frontend | React | React 18.3 + Vite 5 + react-router-dom 6, Context only, plain CSS (`src/styles/app.css`, `extra.css`), axios (`src/lib/api.js`), lucide-react, recharts, react-hot-toast. **No GSAP**, no animation or UI library, no test framework. |
| Database | MySQL | MySQL 8.0.46, `avinya_diagnostics`. Schema in `database/schema.sql`; incremental SQL in `database/migrations/` (`2026_12_25_001..003`); demo seed in `database/seeders.sql`. No `schema_migrations` tracking table. |
| Hosting | Hostinger | `deploy/build-hostinger.sh` → `hostinger-release/`; `deploy/deploy-hostinger-staging.sh` (SSH + mysql CLI). Staging URL is a Cloudflare quick tunnel to the local dev servers. |

## 2. Live data at audit time

- Local DB: 10 tests (demo catalogue, `price` only), 38 appointments, 37 users, 4 `test_centers` rows, 7 roles (`super_admin, lab_admin, crm, lab_technician, collection_staff, patient, test_center`).
- Full DB backup taken before changes (scratchpad, outside repo).
- The Suburban Diagnostics price list supplied as two photos contains 61 tests (codes such as `CB076`, `PATH001404`, `MI150`, `VDC1658`) with Commercial Group, sheet discount %, Standard Price, Discount Amount and Net Amount. **None of this is in the repo or DB yet.**

## 3. Domain findings

### 3.1 Diagnostic test pricing
- `tests` columns: `id, category_id, code, name, description, sample_type, preparation_instructions, report_turnaround_hours, price, home_collection_available, is_popular, status, timestamps, deleted_at`.
- **Missing:** Net Amount, Standard Amount, Markup %, Discount Amount/%, Profit Amount, Profit Margin %, Pricing Status. No pricing service; all totals are computed inline in `AppointmentService::create()` (`backend/services/AppointmentService.php:67-99`) by summing `tests.price` / `test_packages.price`, adding `home_collection_charge`.
- Bookings snapshot item `price` into `appointment_tests.price` and store `appointments.total_amount` → `invoices.subtotal/total` (discount/tax always 0) → `payments.amount`.
- Admin test UI: modal in `src/pages/admin/AdminTestsPage.jsx` with a single Price field; validation in `AdminTestController::validateTestPayload()` (`backend/controllers/AdminTestController.php:64-83`).
- Permissions: catalogue management uses `tests.view` / `tests.manage` (admin-only in practice); no pricing-specific permission.

### 3.2 Single-laboratory requirement — current multi-centre layer (to be removed)
- `test_centers` table; `users.test_center_id`; `appointments.test_center_id NOT NULL`; role `test_center` + permissions `centers.view` / `centers.manage`; `AdminTestCenterController` + `TestCenterService`; `GET /public/test-centers`; `meta.test_centers`; `/admin/test-centers` page; centre `<select>` in `BookAppointmentPage` and admin booking pages; centre-scoped slot/daily capacity in `SettingsService::slotAvailability()` and `AppointmentService::create()`; centre labels on patient/admin/track pages; hero "N test centers" text.
- **305 occurrences across 33 files.** Removal approach and risks in `IMPLEMENTATION_PLAN.md` Phase 1/3.

### 3.3 Home sample collection — what exists vs what is missing
Exists: `appointments.collection_method('lab_visit','home_collection')`, `collection_address`, `collection_agent_id`; `time_slots` (label, start/end, `max_appointments`, `status`, sort); `laboratory_settings` (`home_collection_enabled`, `home_collection_charge`, `daily_capacity`); `collection_staff` + role; `sample_collections` + `sample_tracking` + `laboratory_samples` + `reports`/`report_files`; in-app `notifications`; capacity/duplicate locking in `AppointmentService::create()`; admin assign/status/reschedule actions; 11 appointment statuses and 6 sample statuses.

Missing vs brief:
- Structured address (flat, building, street, area, city, state, PIN), alternate mobile, contact name, optional lat/lng, PIN validation.
- Collection fee snapshot on the appointment (currently only settings value is added to total).
- Blocked dates / holidays (no table, no UI, no validation).
- Statuses "Collector On The Way" and "Collector Arrived"; collector-driven transitions.
- Dedicated admin Home Collections list and Collectors management screens (today: filters + assigning from appointment detail / `AdminSamplesPage`).
- Handover notes/timestamp fields for sample handover to the lab.
- Lab operating hours and report contact info settings (`laboratory_settings` lacks them).
- Reminder / assignment / reschedule / collection-completed notifications.

### 3.4 Frontend routes & gaps
- Public: `/`, `/about`, `/services`, `/tests`, `/tests/:id`, `/packages`, `/packages/:id`, `/home-collection`, `/contact`, `/faqs`, `/track`, `/login`, `/register`, `/book` (patient only). Patient: `/account/*`. Admin: `/admin`, `/admin/appointments*`, `/admin/samples`, `/admin/reports`, `/admin/payments`, `/admin/tests`, `/admin/categories`, `/admin/packages`, `/admin/patients`, `/admin/users`, `/admin/test-centers`, `/admin/settings`, `/admin/faqs`, `/admin/contact-messages`, `/admin/audit-logs`, `/admin/crm*`.
- **No cart** (`Cart` appears only as Recharts `CartesianGrid`); selection happens inline in `/book`; no dedicated confirmation route (navigates to `/account/appointments/:id`).
- Public pages display only `price`; no standard/discount display.
- Admin test table columns: Test / Category / Sample type / Price / Turnaround / Home collection / Status.
- Admin dashboard cards come from `DashboardService::generalDashboard()` (`backend/services/DashboardService.php:67-79`): appointments/collections/reports/revenue — missing explicit Pricing Issues, Tests Below Minimum Margin, Upcoming Home Collections, Reports Ready, Total Tests/Bookings naming per brief.
- Hero: `src/pages/public/HomePage.jsx:117-232` + `src/styles/extra.css:406-1075`. Details in `HERO_SECTION_AUDIT.md`.

### 3.5 Auth, payments, notifications
- Auth: opaque 64-hex bearer tokens, SHA-256 at rest (`auth_tokens`), TTL 7 days; `Auth::requireRole/requirePermission/requireAnyPermission`; patient ownership checks; collection staff scoped to own assignments. Login rate-limited.
- Payments: no gateway. `online` = auto-paid with `SIM-` reference ("Simulated online payment (demo)"); admin updates payment status via `PUT /admin/payments/{id}`.
- Notifications: in-app table + `/patient/notifications`; **no email, SMS or WhatsApp provider configured** (no keys). Brief rule honoured: do not pretend to send.

### 3.6 Security posture (existing)
- PDO prepared statements throughout; bcrypt passwords; report files private outside web root with authenticated download + ownership checks; audit logs; generic errors in production; CORS allowlist; rate limiting on auth/public endpoints; file upload MIME/size validation.
- New requirement: keep Net/Vendor cost, markup, profit and margin out of all public API responses and from roles lacking pricing permission.

### 3.7 Tests / QA / tooling
- No PHPUnit/Pest; no frontend test runner. QA is manual + `agent-browser` (0.27.0) browser automation + markdown reports.
- `backend/scripts/generate_demo_pdfs.php` only generates demo PDFs.
- No migration runner: `deploy/deploy-hostinger-staging.sh` hard-codes 001 and 003 and would re-create test centres after removal — must be fixed.
- Git: remote `origin git@github.com:manetejas00/avinya-diagnostics.git`, branch `main`; no uncommitted changes at audit time.

## 4. Business rules to implement (from brief)

- Default markup 50%: `Selling = Net × 1.50`. Margin is gross margin `(Selling − Net) / Selling × 100` — 50% markup = 33.33% margin.
- Minimum published margin 20% (markup equivalent ≥ 25%), enforced server-side on every save/markup change; block invalid pricing.
- Discount vs Standard Amount: `max(0, Standard − Selling)`; 0% when equal; never negative; warn when Selling > Standard; never auto-change Standard or Net.
- Price-list mapping: sheet "Standard Price" → `standard_amount`, sheet "Net Amount" → `net_amount`; sheet discount columns kept as provenance only.
- Single lab only — no centres/centres-wise anything.

## 5. Audit checklist status

| # | Area | Status |
|---|---|---|
| 1 | Backend architecture | Audited — Core PHP 8 + PDO |
| 2 | Frontend architecture | Audited — React 18 + Vite, plain CSS, no GSAP |
| 3 | MySQL structure | Audited — 34+ tables, no pricing fields |
| 4 | Diagnostic test catalogue | Audited — 10 demo tests; price list not imported |
| 5 | Pricing fields | Audited — only `tests.price`; none of the required fields |
| 6 | Admin dashboard & permissions | Audited — DB-driven permissions, no pricing perms |
| 7 | Customer registration/auth | Audited — opaque tokens, patient role |
| 8 | Booking/checkout | Audited — `/book` 3-step wizard, no cart |
| 9 | Payments | Audited — simulated online only |
| 10 | Home sample collection | Partially present (see §3.3) |
| 11 | Homepage hero | Audited — `HERO_SECTION_AUDIT.md` |
| 12 | Git | Clean `main` at `34bae37`; checkpoint + feature branch created |
| 13 | Deployment | Audited — Hostinger scripts, migration runner gap |
| 14 | Tests/QA | Audited — no automated framework; `agent-browser` + new PHP checks |
