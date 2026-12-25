# QA_REPORT — Avinya Diagnostics Test Path Lab System

**Date:** 25 December 2026  
**Scope:** Full-stack QA of the transformed pathology laboratory platform (Core PHP API + React/Vite frontend + MySQL + Hostinger release layout)

## 1. Test environment

| Component | Version / Detail |
|---|---|
| OS | macOS (darwin) |
| PHP | 8.6.1 CLI (target is PHP 8.2+; code uses PHP 8.2-compatible features — strict types, typed properties, `match`, union types `int|string`) |
| Database | MySQL 8.0.46 (Homebrew), database `avinya_diagnostics` |
| Node.js / npm | Node 20.17.0 / npm 10.8.2 |
| Frontend build | Vite 5.4.21, React 18.3.1, Recharts 2.13.3 |
| Browser automation | `agent-browser` 0.27.0 (headless Chrome via CDP) |
| API dev server | `php -S 127.0.0.1:8000 -t backend backend/router.php` |
| Frontend dev server | `npm run dev` (Vite on `http://127.0.0.1:5173`, `/api` proxy → PHP) |

## 2. Summary of results

| Area | Result |
|---|---|
| MySQL schema import (`database/schema.sql`) | ✅ Pass |
| Seeder import (`database/seeders.sql`) | ✅ Pass — 35 users (incl. 3 Test Center admins), 3 test centers, 20 patients, 10 tests, 5 packages, 30 appointments (10 per center), 24 sample collections, 15 reports, 30 payments/invoices, 12 CRM leads, 25 CRM activities |
| Demo PDF generation | ✅ Pass — 12 dummy report files |
| CRM module (schema/migrations, API, browser flows) | ✅ Pass — see §3.9 |
| Roles, CRM & multi-center isolation (Admin/CRM/Test Center/User, scoped appointments, logs) | ✅ Pass — see §3.11 |
| Illustration images (cropped storyboard, home/about/home-collection, desktop + mobile) | ✅ Pass — 3 images at 966×543 loaded, labelled “Illustrative visual”, mobile `390/390` no overflow |
| PHP syntax lint (all backend files) | ✅ Pass (0 errors) |
| REST API smoke + workflow tests | ✅ Pass |
| Authentication & role/permission matrix | ✅ Pass |
| Booking rules (duplicate, capacity, validation) | ✅ Pass |
| Full lab workflow (booking → assignment → sample → testing → report → delivery) | ✅ Pass |
| Upload security & report download ownership | ✅ Pass |
| Payment / invoice state sync | ✅ Pass |
| CSV export | ✅ Pass (no PHP warnings/deprecations) |
| Rate limiting | ✅ Pass |
| SQL injection / CORS checks | ✅ Pass |
| React production build (`npm run build`) | ✅ Pass |
| Browser E2E tests (public/patient/admin) | ✅ Pass |
| Responsive mobile checks (390×844) | ✅ Pass |
| Hostinger release simulation (`deploy/build-hostinger.sh`) | ✅ Pass |
| Critical/High open defects | 0 |

## 3. API & business-logic test evidence

### 3.1 Public endpoints
- `GET /api/health` → `success:true`.
- `GET /api/public/home` → 5 popular tests, 5 packages, 6 FAQs, settings.
- `GET /api/public/tests?search=cbc` → 1 match (search/filter/sort/pagination verified with `category`, `sort`, `page`, `per_page`).
- `GET /api/public/tests/1` → CBC detail; `404` for inactive/missing.
- `GET /api/public/packages` → 5 packages with included items; package detail by numeric ID and by slug verified (a strict-type bug was found and fixed here, see §8).
- `GET /api/public/time-slots?date=...` → 6 slots, daily capacity/remaining and per-slot availability computed from MySQL.
- `GET /api/public/meta` → status dictionaries + public settings.
- `POST /api/public/contact` → `201`, message stored in `contact_messages` (also verified via browser UI; record id 3 created).
- `GET /api/public/track/TPL-2026-000001?mobile=9000000101` → correct status `Sample Received at Laboratory`, 10 progress steps, history; wrong mobile → `404` generic message; cancelled appointment returns `Cancelled` + reason; injection-style reference → `404`.

### 3.2 Authentication & authorization
- Login for lab admin returned role + 27 permissions; token length 64 hex.
- Invalid email/password → `401`; inactive account logic implemented; duplicate registration → `422`.
- Registration created a patient user + linked patient row and returned token; login with new account worked; password change invalidated old token (`401`) and returned a fresh token.
- Unauthenticated `/api/admin/dashboard` → `401`; patient token on admin endpoints → `403`.
- Role matrix (verified over HTTP):

| Endpoint | lab_admin | crm | lab_technician | collection_staff | patient |
|---|---|---|---|---|---|
| `/admin/dashboard` | 200 | 200 | 200 | 200 (scoped) | 403 |
| `/admin/appointments` | 200 | 200 | 200 | 200 (own only) | 403 |
| `/admin/samples` | 200 | (no permission — 403 expected) | 200 | 200 (own only) | 403 |
| `/admin/reports` | 200 | 200 | 200 | 403 | 403 |
| `/admin/payments` | 200 | 200 | 403 | 403 | 403 |
| `/admin/users` | 200 | 403 | 403 | 403 | 403 |
| `/admin/tests` (read) | 200 | 200 | 200 | 403 | 403 |
| `/admin/tests` (create) | 201 | 403 | 403 | 403 | 403 |
| `/admin/settings` | 200 | 403 | 403 | 403 | 403 |
| `/admin/audit-logs` | 200 (super admin verified) | 403 | 403 | 403 | 403 |

- Collection staff visibility: list showed only 4 appointments/samples assigned to `Demo Collector One`; attempting to update another collector's sample → `403`; `received_at_lab` by collector → `403` (only collected/not_collected/rescheduled allowed).
- CRM could create patients and manual appointments and update payments; could not manage tests/users/settings or view audit logs. Lab technician could upload/verify reports but not publish (`403`) and not access payments/users/settings.
- Lab admin creating a Super Admin → `403` (only Super Admin allowed); Super Admin self-delete → `409`; last active Super Admin protection implemented.

### 3.3 Booking rules
- Patient1 booked test 1 (lab visit, online simulated) → `201`, ref `TPL-2026-000031`, payment status `paid`, total `450.00`.
- Duplicate same patient + date + slot → `409` ("active booking already exists").
- Patient2 booked package 1 (home collection, cash) → `201`, ref `TPL-2026-000032`, payment `pending`, total `1499.00`.
- Admin manual booking with inline new patient → `201`, ref `TPL-2026-000033` (after regex validator fix).
- **Slot capacity:** slot 2 on a future date filled with 4 patient bookings (`201` each); 5th booking → `409` "time slot is fully booked"; availability endpoint reported `booked=4`, `remaining=0`, `available=false`.
- **Daily capacity** enforced (max 40 default; configured via settings).
- Past date booking → `422`; home collection without address → `422`; home collection on lab-visit-only item → `422`; empty items → `422`.
- Browser UI also surfaced the duplicate-booking `409` message correctly and allowed choosing a different slot.

### 3.4 Full laboratory workflow (API + browser)
For appointment 32 (`TPL-2026-000031`, 3 items, home collection):
1. Assign collection agent (staff 1) → appointment `collection_agent_assigned`, sample `assigned` (staff linked), history appended.
2. Sample `pending` → appointment `sample_collection_pending`.
3. Sample `collected` → appointment `sample_collected`; `collected_at` set; remarks saved.
4. Sample `received_at_lab` → appointment `sample_received`, laboratory sample created with status `received`, received timestamp set.
5. Appointment `testing_in_progress` → lab sample `processing`; report record ensured (`RPT-2026-00032`, pending).
6. Appointment `quality_check` → lab sample `quality_check`.
7. Report upload (PDF 801 bytes) → `uploaded`, version 1, file recorded; file input via browser upload dialog verified.
8. Verify → `verified` (verified_by lab admin, timestamp); verified by lab technician as well in separate test.
9. Publish → `published`, appointment automatically advanced to `report_ready`; patient notification created.
10. Mark delivered → `delivered`, appointment advanced to `report_delivered`.
11. Patient report list showed `RPT-2026-00032` Delivered; download request returned `200 application/pdf` (801 bytes, valid `%PDF-1.4`); wrong patient download → `404`; unauthenticated → `401`; staff download → `200`.
- Gate tests: `report_ready` before upload → `422`; `report_delivered` before upload → `422`; `collection_agent_assigned` without agent → `422`; `report_ready` without verification → `422`; `report_delivered` before publish → `422`; cancelled appointment updates/assignment → `409`; ready/delivered appointment cancellation → `409`.
- Report replacement: re-upload on a published report created version 2, reset to `uploaded`, moved appointment back to `quality_check` with history note; re-verify + re-publish restored `published` / `report_ready`; delivered reports reject replacement (`409`) and cancelled appointment reports reject upload (`409`).

### 3.5 Sample management
- Rescheduled sample status persists notes; `not_collected`/`rescheduled` keep appointment status unchanged; tracked in `sample_tracking` history.
- Browser: collector1 updated assigned sample `SMP-2026-000032` to `rescheduled` with note via modal; dropdown only offered allowed statuses (`not_collected`, `rescheduled`).
- Admin sample detail modal renders full tracking history.

### 3.6 Payments & invoices
- Update payment pending → paid set `paid_at`, synced appointment `payment_status` and invoice status (`paid`); refunded sync verified; refunded → paid rejected `409`.
- Browser modal saved a note update; DB reflected change; modal closed.
- Invoice modal renders items/totals/status/payment records; printable via print stylesheet/window (patient and admin endpoints tested opening).
- Receipt data endpoint (`/admin/appointments/{id}/receipt`) returns full appointment payload; browser “Print receipt” action opens a print window with receipt HTML.

### 3.7 Test catalogue & admin CRUD
- Created category → `201`; created test (price 499.50, TAT 24, home collection) → `201`; duplicate test code → `422`; updated price/name → `200`.
- Created package with the test → `201`, test_count 1; deleting a test referenced by a package → `409`; deleted package → `200`; then test → `200`; category → `200`. Category with tests cannot be deleted (`409`).
- Admin tests page displayed rows; New Test modal exposes all fields (11 controls); packages page modal includes searchable test picker; categories CRUD modal functional (browser checked).
- Admin patients: created/updated/search returned correct record; detail modal shows family & appointment history.
- Staff users: 12 staff shown (patients excluded after fix); create/edit/reset-password/delete verified via API; UI edit modal verified; Super Admin creating collection staff auto-created profile; creating collection_staff via PUT also created profile and appeared in assignment list.
- FAQs created/updated/deleted; contact messages list/status update verified.
- Settings update validated (daily capacity 42 accepted; invalid capacity 0 / bad URL → `422` with field errors; restored 40). Time slots tab shows 6 slots; New Time Slot modal opens (CRUD verified via API); slot deletion blocked when referenced (`409`).
- Audit logs showed auth, appointment, status, sample, report, payment, user, settings, export entries (17+ rows after browser tests).

### 3.8 Export
- `GET /api/admin/appointments/export` returned `text/csv` with UTF-8 BOM and full header row; no PHP deprecation warnings after `fputcsv` escape argument fix.

### 3.9 CRM module (leads, follow-ups, conversion, booking link)
- **Schema/migrations:** fresh `schema.sql` + `seeders.sql` import created **12 fictional CRM leads, 25 activities, 1 sequence row, 2 CRM permissions and 6 role-permission grants** (Super Admin, Lab Admin, Receptionist). `migrations/2026_12_25_001_crm_schema.sql` applied idempotently (re-run gave the same 2 permissions / 6 grants). `migrations/2026_12_25_002_crm_demo_data.sql` applied to a seeded database without CRM tables and created 12 leads + 25 activities. CRM migration was also applied to the running local database without disturbing existing data.
- **Permissions:** `lab_admin` (Admin) and `crm` (CRM) received `crm.view` + `crm.manage` (meta/summary/leads 200). `lab_technician` meta/list/create → `403`; patient leads → `403`; test center leads → `403`; unauthenticated CRM → `401` (inherits guard behavior).
- **Read APIs:** `/admin/crm/meta` returned 7 statuses, 9 sources, 7 activity types, 4 assignable staff; `/admin/crm/summary` returned 8 cards, 3 charts, 8 upcoming follow-ups, 6 recent leads (counts matched DB: 12 total, 3 new, 1 converted, 8.3% conversion, 4 overdue at seed). Lead list filters worked: `status=follow_up` → 2 leads (Sagar Bhosale, Pooja Shinde); `due=overdue` → 4 leads; pagination/counts verified. Detail 1 showed 2 activities, 1 overdue, follow-up state `overdue`.
- **Write APIs:** create lead → `LEAD-2026-000013`; update status `contacted` + reassignment → status-change and assignment activities appended; schedule follow-up `due_at +2d` → `next_follow_up_at` updated and open count 1; log completed call → `last_contacted_at` set; complete follow-up → completed state/outcome saved and `next_follow_up_at` recalculated to null; convert lead → created patient #22 (second call idempotent, same patient), lead status `converted`, conversion activity added; `POST /admin/appointments` with `lead_id` created `TPL-2026-000033` and linked `appointment_id` + timeline activity; public contact form POST created `contact_message` + CRM lead `LEAD-2026-000014` (`source=website`, linked to message); deleting a lead soft-deleted it (`200`) while patient/appointment stayed; technician create → `403`.
- **Browser (agent-browser):** admin sidebar shows CRM group (CRM Overview, Leads, Follow-ups & Tasks); `/admin/crm` rendered 8 cards, 3 charts, 2 tables; `/admin/crm/leads` showed 12 seeded leads; “New lead” modal created `LEAD-2026-000015` and navigated to detail; detail page scheduled a follow-up through the form, logged a completed interaction, completed the follow-up via modal (outcome + notes persisted, next follow-up cleared), converted the lead to patient #23, and “Book appointment” opened `/admin/appointments/new?patient_id=23&lead_id=15` with the patient preselected and lead banner; submitting created `TPL-2026-000034` and linked lead 15 (`appointment_id=35`); `/admin/crm/activities` listed 9 open follow-ups, completed one via modal and deleted one via confirmation (DB count 38→37); Completed tab showed 21 records with pagination; mobile 390×844 CRM overview showed 8 cards with no horizontal overflow (`390/390`); no console errors. (The automation helper did not populate `datetime-local` via `fill`; the app correctly showed “Choose a due date and time” validation, and setting the native value submitted normally — not an app defect.)
- **Fixes during CRM QA:** (a) removed an accidental `undefined` token in the estimated-value validation; (b) fixed a MySQL collation mismatch (`utf8mb4_unicode_ci` tables vs `utf8mb4_0900_ai_ci` connection/temp table in the demo seeder) by declaring the temp-table collation and adding `SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci` in seeders/migrations and on the PDO connection.

### 3.10 Security tests
- **SQL injection:** `GET /public/tests?search=' OR 1=1 --` → `200`, 0 results (prepared statements); login email `' OR 1=1 --` → `422` validation; tracking ref injection → `404`.
- **Upload validation:** PHP script renamed `.pdf` (`fileinfo` text/x-php) → `422`; text file named `.pdf` → `422`; missing file → `422`; valid PDF accepted. Uploaded files stored with random names; direct path not web-exposed in release layout.
- **Rate limiting:** 7 failed logins for same email → attempts 1–5 `401`, attempts 6–7 `429` "Too many attempts. Please try again in 15 minute(s)." (block persisted in DB with `Retry-After` header).
- **CORS:** allowed origin `http://localhost:5173` received `Access-Control-Allow-Origin` + `Vary: Origin`; disallowed origin received no ACAO header; `OPTIONS` preflight returned `204`.
- **Auth guards:** no token admin → `401`; patient admin → `403`; patient another patient's report → `404`; old token after password change → `401`.
- Generic error mode tested in release simulation with `APP_DEBUG=false` (no internal tracebacks exposed).
- All PHP code passes syntax lint; production errors logged server-side (`backend/logs/app.log`, `php-error.log`).

### 3.11 Roles, CRM role & multi-center isolation
- **Schema/migrations:** fresh `schema.sql` + `seeders.sql` created 7 roles (`super_admin`, `lab_admin` label Admin, `crm`, `lab_technician`, `collection_staff`, `patient`, `test_center`), 31 permissions (added `centers.view`/`centers.manage`), 3 active `test_centers`, 35 users and 30 appointments distributed 10/10/10 across centers. Existing local DB upgraded with `migrations/2026_12_25_003_roles_test_centers.sql`: receptionist role renamed to `crm` (demo names updated), `test_center` role + 3 demo center admins created, `users.test_center_id`/`appointments.test_center_id` added and existing appointments backfilled round-robin; verified 3 centers with 11/11/12 appointments.
- **Permission matrix:** audit logs (`/admin/audit-logs`) → `200` only for Super Admin and Admin (`lab_admin`); CRM, Test Center, Lab Technician, Collection Staff and Patient → `403`; Audit Logs nav hidden for those roles. Test Centers endpoints (`/admin/test-centers`) → `200` for Super Admin/Admin/CRM, `403` for Test Center. CRM endpoints → `403` for Test Center. User (`patient`) → `403` on admin endpoints. Test Center accounts receive no `dashboard.view` (login/landing redirects to `/admin/appointments`; `/admin` redirects there; `/admin/test-centers` shows Access Denied).
- **Center isolation (API):** Admin and CRM list saw all 34 appointments across centers `[1,2,3]`; Test Center accounts saw only their own center (center1 11 rows, center2 11, center3 12; each returned only its own `test_center_id`; sum = admin total). Center1 GET another center's appointment → `404`; update other center's appointment → `404`; update status other center → `404`; own detail returned `test_center.name = Demo Test Center North`. Export as Admin included rows for all 3 centers; export as center1 included 11 rows, all "Demo Test Center North". Center1 creating an appointment with payload `test_center_id: 2` was forced to its own center 1 (`TPL-2026-000035`, center=North); center1 status update own → `200 Appointment Scheduled`; center1 PUT trying to move appointment to center 2 stayed center=North; Admin PUT moved the same appointment to center 3 (`Demo Test Center South`); center1 create with `lead_id` → `403`. Newly created Test Center user (center 4) saw 0 appointments in its center; `/admin/users` and `/admin/test-centers` → `403`.
- **Centers CRUD:** Admin created center `QA Test Center` code `qat1` → stored uppercase `QAT1`; duplicate code → `422`; update name/city → `200`; delete center with appointments → `409`; delete with assigned staff → `409`; after deleting its test user, delete empty center → `200` soft delete. Public meta returned 3 active centers sorted by name; unknown center on booking → `422`.
- **Booking & capacity:** Patient booking without `test_center_id` → `422` (`Test center id is required`); with center 2 → `201` `TPL-2026-000036` center `Demo Test Center Central`; public track returned `test_center {name: Demo Test Center Central, city: Demo City}`; invalid center `999` → `422` (`Test center not found`). `/public/time-slots?date=…&test_center_id=1` returned `test_center_id=1` and center-scoped counts; admin appointment list filter `test_center_id=2` returned only center 2 rows (12 rows in test run); patient appointment detail/list and admin detail display the test center; reschedule modal shows Test center (enabled for Admin, disabled/pre-filled for Test Center).
- **Staff assignment:** `POST /admin/users` with `role_id=test_center` and no `test_center_id` → `422`; with center id → `201` with `test_center_name` populated; Staff & Users table shows Test center column; New staff modal dynamically shows required Test center select for role Test Center; center user login returned role `test_center`, 8 permissions, and managed only its own center.
- **Browser (agent-browser):** center1 login landed `/admin/appointments` (11 rows, all center North; sidebar only Appointments, Lab Tests, Packages, Categories, Patients; no Dashboard/CRM/Payments/Test Centers/Audit Logs); `/admin/test-centers` → Access Denied; center2 appointment URL → “Appointment not found”; own appointment detail showed center row; `/admin/appointments/new` center select disabled/pre-filled `Demo Test Center North`; Admin login dashboard + sidebar included CRM, Test Centers, Staff & Users, Audit Logs; Test Centers page showed 3 rows; Admin/CRM appointment filter by center 2 returned only Central rows; Staff & Users modal showed Test center field when role Test Center chosen; CRM login (`role=crm`) showed CRM group + Test Centers, no Audit Logs nav, `/admin/audit-logs` → Access Denied, CRM leads loaded 13 rows; Patient user booking flow selected `Demo Test Center Central`, slot `08:00 AM - 09:00 AM`, review showed test center, confirmed `TPL-2026-000037` saved with `test_center_id=2`; mobile Test Centers page 390/390 no overflow.

## 4. Frontend build & browser E2E evidence

### Production build
`npm run build` succeeded (Vite 5.4.21) with route-level code splitting chunks after manualChunks:
- `assets/index-*.css` ≈ 49.66 kB (gzip 10.33 kB)
- `assets/react-vendor-*.js` ≈ 202.15 kB (gzip 68.15 kB)
- `assets/index-*.js` ≈ 467.77 kB (gzip 94.62 kB)
- `assets/charts-*.js` ≈ 413.04 kB (gzip 111.30 kB)
No TypeScript/ESM import errors; all `lucide-react`/Recharts imports resolved.

### Browser (agent-browser, headless Chrome)
- **Public pages:** Home (hero, nav, popular tests/packages), About, Services (6 service cards, categories), Tests list (9 cards per page, search returns 1 for CBC, filters/sort), Test detail (CBC), Packages (5 cards), Package detail (3 included tests — fixed), Home Collection (4 step cards), FAQs (10 items), Contact (form success + validation + DB record), Track (valid lookup showed progress and 6 history items; wrong mobile showed error).
- **Auth & guards:** visiting `/account` while logged out redirected to `/login`; patient login landed on `/account`; patient header/portal nav showed 8 links; logout redirected to `/login`.
- **Patient:** overview stats (upcoming 1, total 2→3, reports, notifications), appointments list (3 rows), appointment detail with 10-step tracker; booking wizard selected test + HbA1c + package (multi-item, total ₹2,599 incl. home collection), address entry, slot selection, simulated online payment, confirmation created `TPL-2026-000031`; invoice modal opened with sheet; family member added via modal (DB row created); notifications “Mark all as read” reduced unread 3→0; profile page populated with saved values; reports page listed delivered report and triggered PDF download (`200`).
- **Admin:** login as `labadmin@demo...` landed `/admin`; dashboard rendered 11 stat cards + 6 chart panels from MySQL; appointments search found `TPL-2026-000031`; detail page: assigned agent via select, updated sample to collected, updated status to testing_in_progress, uploaded PDF via file input, verified, published, delivered; DB states confirmed at each step; invoice modal opened; payment modal opened and saved notes; receipt print button present; new appointment page created `TPL-2026-000032` via UI after duplicate error on same slot; staff users list (12); patients search + detail modal; tests new-test modal; samples view modal; settings → Time slots tab (6 rows) → New time slot modal; contact message modal; audit logs page; FAQs page; packages/categories pages; no console `[error]` entries observed in final checks (only earlier React Router future-flag warnings before enabling future flags).
- **Collection staff role:** login landed admin; sidebar only shows Dashboard/Appointments/Sample Collections; `/admin/payments` shows “Access denied”; `/admin/appointments/{notOwn}` shows “You can only view appointments assigned to you.”; appointment list 4 own rows; sample update modal only offered `not_collected` / `rescheduled`; update persisted with note.
- **CRM pages:** CRM Overview (8 stat cards, 3 charts, pipeline summary, upcoming follow-ups, recent leads), CRM Leads (filters, create modal, pagination), Lead Detail (timeline, schedule follow-up, log interaction, complete/delete activities, quick status, edit modal, convert to patient, book appointment link with preselected patient & lead banner), Follow-ups & Tasks (tabs Open/Overdue/Due today/Completed/All, complete/delete modals, search/filter/pagination); verified desktop and mobile (390px, no overflow).
- **Illustration images:** cropped the supplied three-frame Diagnostics storyboard into `public/images/diagnostics/sample-collection-{prep,draw,tube}.jpg` (966×543 JPEG, 64–67 KB each) and used them in the home hero card, home-collection section, home-collection page and About page via a shared `IllustrativeImage` component. Browser-checked: images loaded at natural 966×543; home hero image eager-loaded, home-collection section lazy-loaded, About and Home Collection images visible; desktop screenshots reviewed; mobile 390×844 no horizontal overflow (`390/390`). Each image has an “Illustrative visual” tag and caption noting it is not an actual facility photograph; original storyboard preserved at `docs/brand/avinya-diagnostics-storyboard.jpg`.
- **Hero redesign:** layered navy/orange/blue/green background with grid and ring decoration; pulsing eyebrow, gradient headline, enhanced search with popular test chips (CBC, HbA1c, Thyroid, Lipid Profile), Book/Track CTAs, 4 trust tiles, and a right-side collage (sample-collection imagery + overlapping thumbnail + floating white tracking card with 4 steps, 10-stage workflow, dynamic test-center count). Verified at 1366×900, 1024×800 (copy then visual, no overflow `1024/1024`) and 390×844 (`390/390`); no horizontal overflow; illustrative labels remain visible and not obscured.
- **Roles & test centers:** Test Center account (center1) landed on `/admin/appointments` with only 11 center-North rows and restricted sidebar; Admin/CRM appointment list showed 3 centers with Test Center filter/column; Test Centers CRUD page rendered 3 rows + New/Edit modal; Staff & Users modal showed Test center select for Test Center role and Test center column in table; Admin Audit Logs opened while CRM/Test Center were denied; patient booking selected `Demo Test Center Central` and confirmation `TPL-2026-000037` saved with `test_center_id=2`; mobile Test Centers page `390/390`.
- **Responsive:** 390×844 viewport — no horizontal overflow on Tests page (`scrollWidth == 390`); mobile hamburger opens 11-link drawer plus account/book actions; mobile home hero, test cards and admin stats stack cleanly (screenshots reviewed).

## 5. Hostinger release simulation

- Ran `bash deploy/build-hostinger.sh`: produced `hostinger-release/` with `public_html/index.html`, hashed assets, root `.htaccess`, `public_html/api/` (runtime files only), `storage/reports`, `storage/tmp`, schema/seeders, `.env.example`, release README.
- Simulated production layout on port 8100 with `APP_ENV=production`, `APP_DEBUG=false`, `.env` placed **outside** `public_html` and private storage outside `public_html`:
  - `/api/health` → 200 OK
  - `/api/public/tests` → 200 (10 tests)
  - Login via `/api/auth/login` → 200 (env loaded from outside public_html; DB connected)
  - Static `index.html` + hashed assets present; title correct; debug=false response had no traces.
- `.htaccess` files implement `/api` passthrough, SPA fallback, directory index off, sensitive path blocking, dot-file denial. (Apache itself is not available on macOS; rewrite semantics were reviewed and the API's `Request::path()` prefix stripping was exercised through the release layout.)

## 6. Browser/UI screenshots reviewed

Desktop home (header one-line nav), admin dashboard (sidebar, 11 stat cards, overview grid, charts start), patient overview, booking confirmation tracker, tracking result, invoice modal, mobile home + hamburger drawer, mobile tests list.

## 7. Issues found during QA and fixed

| # | Issue | Fix |
|---|---|---|
| 1 | `appointment_tests` CHECK constraint could not reference FK columns with `ON DELETE SET NULL` (MySQL error 3823 during schema import) | Removed the CHECK constraint; item type/snapshot columns retain integrity and app logic enforces at least one item. |
| 2 | Booking failed `500` because `time_slots` has no `deleted_at` column but queries filtered on it | Removed invalid condition from both slot lookups. |
| 3 | Mobile regex validation always failed (`rule: regex:/.../` was double-wrapped with delimiters) — broke registration, profile update, admin patient create and manual booking | Fixed `Validator` to use already-delimited regex patterns directly. |
| 4 | `GET /public/packages/{id}` threw strict-type error (string passed to `int` parameter) | Changed `TestService::publicPackage(int|string $idOrSlug)`. |
| 5 | API sample status order treated `pending` before `assigned`, causing `collection_agent_assigned → sample_collection_pending` to skip sample status update | Corrected sample progression order to assigned → pending → collected → received_at_lab. |
| 6 | CSV export leaked PHP 8.6 `fputcsv()` deprecation warning into output | Passed explicit `','`, `'"'`, `''` arguments to both `fputcsv` calls. |
| 7 | Home collection charge setting was not applied to booking totals | Charged configured amount for home collection bookings; UI summary/invoice reflects it. |
| 8 | Admin “Staff & users” screen listed patient accounts and allowed editing them as staff | Restricted list to non-patient roles and blocked user-management mutations on patient accounts. |
| 9 | Header nav labels wrapped at 1280px due to long doctor-era labels | Shortened header-only labels + `white-space: nowrap`; verified desktop/mobile. |
| 10 | React Router future-flag warnings and large single JS chunk | Enabled v7 future flags; added manualChunks vendor split in `vite.config.js`. |
| 11 | Legacy doctor app files were unexpectedly restored mid-session and old CRA/Node dev servers still ran on port 3000 | Stopped legacy processes, re-removed tracked doctor files/assets, rebuilt; verified source tree contains only new app (59 files). |
| 12 | Site used a teal placeholder palette and no official logo (only the upstream DoctorOnCall logo existed at audit) | Company supplied the official Avinya Diagnostics logo; integrated transparent/512px versions + logo favicon in header, footer, admin sidebar, auth pages, invoices and receipts; replaced all design tokens/gradients/charts/print styles with the logo palette (orange `#f26b0f`, blue `#0b4ea2`, green `#3a9d32`, navy `#0b1c3f`). Rebuilt and re-verified in browser (home desktop/mobile, login, admin dashboard; 11 cards / 6 charts, 0 console errors, no horizontal overflow). |
| 13 | CRM estimated-value validation referenced an accidental `undefined` constant | Removed the stray check; validation now uses null/empty comparison only. |
| 14 | Fresh `seeders.sql` / CRM demo migration failed with MySQL error 1267 (collation mix `utf8mb4_unicode_ci` vs `utf8mb4_0900_ai_ci` on CRM activity seed join) | Declared `utf8mb4_unicode_ci` on the temp table, added `SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci` to seeders/CRM migrations, and set the PDO connection collation in `Database`. Re-tested fresh schema+seed and both migration paths successfully. |

## 8. Known limitations / notes (not defects)

- **Logo & brand palette (resolved post-QA):** The company supplied the official Avinya Diagnostics logo during the brand update. It is integrated at `public/brand/avinya-logo-transparent.png` and `public/brand/avinya-logo-512.png` (original preserved in `docs/brand/avinya-logo-original.png`, favicon generated to `public/favicon.png`), and the website palette uses the logo's orange, blue, green and navy colors. Earlier doctor-era logo assets were removed and never used.
- **Fictional data only:** Seed accounts (`@demo.avinya.test`) and records are fictional; production must not expose these credentials. Password for all demo users is `Demo@1234`.
- **Simulated payments:** No live payment gateway; Online Payment marks the booking paid in DB with a `SIM-` reference. Session/checkout with real credentials should be implemented separately before collecting money.
- **Notifications:** In-app notifications only; no email/SMS provider configured (brand rules also forbid inventing an email address).
- **Address/email settings:** Blank by default; admins configure through Settings & Slots when confirmed.
- **Hostinger live deployment:** Not pushed to a live Hostinger account from this environment; compatibility verified through a release build and simulated production layout (PHP built-in server + outside-webroot env/storage + `.htaccess` review).
- **Git remote push:** Changes were committed locally (see git history). Pushing to the existing GitHub repository was not performed without explicit confirmation; the checkpoint branch preserves the pre-transformation state.
- Dummy PDFs are placeholders for workflow testing and are clearly labelled as demo/non-diagnostic on the report/demo data; they must never be presented as real diagnostic reports.

## 9. Final sign-off

- All critical and high-priority issues found during implementation and QA were fixed and retested.
- Backend API, database workflow, React production build, browser E2E flows, mobile layouts and Hostinger release packaging all pass.
- The application is ready for staged deployment on Hostinger shared hosting after replacing demo data/credentials and supplying the approved Avinya Diagnostics logo.
