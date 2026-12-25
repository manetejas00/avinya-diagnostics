# Avinya Diagnostics — Pricing Management, Home Sample Collection, Hero Redesign & QA

**Project:** `/Users/tejasmane/Documents/Projects/avinya-diagnostics`
**Branch:** `main` (clean at `34bae37`) · **Repo:** `git@github.com:manetejas00/avinya-diagnostics.git`
**Date:** 25 Dec 2026

## 0. Confirmed decisions (user answered)

| Decision | Choice |
|---|---|
| Backend stack | **Keep the existing Core PHP 8 + PDO API** (brief says "Laravel" but none exists — no Composer, no ORM). All work goes into `backend/`. |
| Multi-centre layer | **Remove completely** — archive rows, drop `test_centers` + `test_center_id` columns, delete `test_center` role access, endpoints, pages and booking centre picker. |
| Suburban Diagnostics price list (61 rows from the two photos) | **Import all 61 as active tests** with Net Amount + Standard Price from the sheet, default 50% markup. Category/sample type/TAT are derived (not on the sheet). Existing 10 tests stay untouched and show "Pricing incomplete" until a cost is entered. |
| Cart | **Add a real persistent cart** (`/cart`, header count) that feeds the existing `/book` wizard. |

## 1. Baseline audit findings (drives every choice below)

- API is custom Core PHP (router `backend/routes/Router.php`, controllers → services → raw PDO `Database`), no models/migrations framework. Schema lives in `database/schema.sql`; incremental SQL in `database/migrations/2026_12_25_00{1,2,3}_*.sql`; demo seed in `database/seeders.sql`.
- `tests` has only `price`. **No** net/standard/markup/margin/profit columns anywhere. Booking totals sum `tests.price` in `AppointmentService::create()` (`backend/services/AppointmentService.php:67-99`).
- Multi-centre: `test_centers` table, `users.test_center_id`, `appointments.test_center_id NOT NULL`, role `test_center`, perms `centers.view/manage`, `GET /public/test-centers`, `/admin/test-centers`, centre picker in booking, centre-scoped slot capacity (`SettingsService::slotAvailability()` L269-334, `AppointmentService` L115-132), plus UI labels. **305 references across 33 files.**
- Home collection already exists: `appointments.collection_method/collection_address`, `time_slots` (label, start/end, max_appointments, status), `collection_staff`, `sample_collections`, `sample_tracking`, `laboratory_samples`, `collection_staff` role token, in-app `notifications`. **Missing:** structured address/PIN, honour-collection fee snapshot column, blocked dates/holidays, `collector_on_the_way` / `collector_arrived` statuses, dedicated admin Home Collections / Collectors screens, handover notes.
- Auth: opaque bearer tokens (`backend/helpers/Auth.php`, `TokenService`), permissions in DB checked with `Auth::requirePermission()`. No email/SMS/WhatsApp, no payment gateway (online = simulated `SIM-` paid). In-app notifications only.
- Frontend: React 18 + Vite, plain CSS (`src/styles/app.css`, `extra.css`), Context only, axios `src/lib/api.js`. **No GSAP, no animation lib, no test framework.** No cart today; `/book` is a 3-step wizard (RequireAuth patient). Hero = `HomePage.jsx:117-232`.
- Existing imagery: `public/images/diagnostics/sample-collection-{prep,draw,tube}.jpg` (crops of `docs/brand/avinya-diagnostics-storyboard.jpg`). Used: tube→hero, prep→hero thumb/About/HomePage section, draw→HomeCollectionPage. No image-generation tool exists in this environment.
- Deploy: `deploy/build-hostinger.sh` → `hostinger-release/`; `deploy/deploy-hostinger-staging.sh` hard-codes applying migrations 001 and 003 (L182-193). **Trap:** its 003 guard (`appointments.test_center_id` missing) would re-create test centres after we drop the column — must be replaced by a runner.
- Skills: 38 project skills in `.opencode/skills` (mirrored in `.commandcode/skills`), 281 agents; session skills include `agent-browser`, `design`, `web-design-guidelines`, `web-quality-*`, `vercel-*`. **No Laravel/PHP/MySQL/GSAP/Git/QA-automation skill**; `playwright-best-practices` exists but Playwright is not installed → browser QA via `agent-browser`.

## 2. Guardrails

1. **Checkpoint first:** create `checkpoint/pre-pricing-homecollection-hero` at `34bae37`; work on `feat/pricing-homecollection-hero`; merge to `main` at the end.
2. **Audit docs before code** (Phase 0) and archive the previous `PROJECT_AUDIT.md` / `QA_REPORT.md` to `docs/archive/` (they describe the earlier transformation) instead of losing them.
3. Never fabricate prices, contact details, certifications, stats or reviews. Never overwrite existing business data. No public exposure of `net_amount`, `markup_percent`, profit or margin.
4. Every monetary value `DECIMAL(10,2)`; all pricing writes go through one service; booking + bulk pricing inside `Database::transaction(...)`.
5. All new admin actions log via `Audit::log(...)`.
6. Payment gateway, email/SMS/WhatsApp stay as-is (simulated/in-app); reports state this honestly.

## 3. Work plan

### Phase 0 — Audit deliverables, branches, baseline screenshots

- `git branch checkpoint/pre-pricing-homecollection-hero` ; `git switch -c feat/pricing-homecollection-hero`.
- Move existing `PROJECT_AUDIT.md`, `QA_REPORT.md` → `docs/archive/`.
- Write new `PROJECT_AUDIT.md` (current state above), `IMPLEMENTATION_PLAN.md` (this plan), `SKILLS_AUDIT.md` (inventory + mapping + gaps: no Laravel/PHP/MySQL/GSAP/Git/QA skill; agent-browser used for E2E; plain-PHP test script added).
- Start servers (`npm run api`, `npm run dev`), check staging URL reachability (fall back to `http://127.0.0.1:5173` and note it), capture **before** hero screenshots at 1440 / 1280 / 768 / 390 with `agent-browser` into `docs/qa/hero-before/`, and write `HERO_SECTION_AUDIT.md`.

### Phase 1 — Migration foundation (`database/migrations/`, `schema.sql`, `seeders.sql`)

New files (applied in order by a runner; each ends with `INSERT INTO schema_migrations`):

- **`2026_12_25_004_pricing_fields.sql`**
  - `CREATE TABLE IF NOT EXISTS schema_migrations (filename VARCHAR(190) PK, applied_at DATETIME)`; seed rows for 001–003 as already applied.
  - `tests`: `net_amount DECIMAL(10,2) NULL`, `standard_amount DECIMAL(10,2) NULL`, `markup_percent DECIMAL(6,2) NOT NULL DEFAULT 50.00`, `profit_amount DECIMAL(10,2) NULL`, `profit_margin_percent DECIMAL(6,2) NULL`, `discount_amount DECIMAL(10,2) NULL`, `discount_percent DECIMAL(6,2) NULL`, `pricing_status ENUM('valid','below_minimum_margin','incomplete') NOT NULL DEFAULT 'incomplete'`; index `(pricing_status)`. Backfill: `pricing_status='incomplete'` for rows with NULL net (the 10 existing tests). **`tests.price` stays the Selling Amount** (no rename → booking/invoice code unchanged).
  - `appointment_tests`: `standard_amount DECIMAL(10,2) NULL`, `discount_percent DECIMAL(6,2) NULL` (per-line snapshot for admin booking display).
  - Insert permissions `pricing.view`, `pricing.manage`; grant both to `super_admin` and `lab_admin` only.
- **`2026_12_25_005_home_collection.sql`**
  - `appointments`: add `contact_name VARCHAR(150) NULL`, `contact_mobile VARCHAR(20) NULL`, `alternate_mobile VARCHAR(20) NULL`, `address_flat VARCHAR(100) NULL`, `address_building VARCHAR(150) NULL`, `address_street VARCHAR(190) NULL`, `address_area VARCHAR(150) NULL`, `address_city VARCHAR(100) NULL`, `address_state VARCHAR(100) NULL`, `address_pincode CHAR(6) NULL`, `latitude DECIMAL(9,6) NULL`, `longitude DECIMAL(9,6) NULL`, `collection_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00`; extend `status` ENUM with `collector_on_the_way`, `collector_arrived` (after `collection_agent_assigned`); index `(collection_method, appointment_date)`.
  - New table `collection_blocked_dates` (`id`, `blocked_date DATE UNIQUE`, `reason VARCHAR(190)`, `created_by_user_id`, `created_at`).
  - `sample_collections`: `handover_notes TEXT NULL`, `handed_over_at DATETIME NULL`, `handed_over_by_user_id INT UNSIGNED NULL`.
  - `laboratory_settings`: INSERT IGNORE keys `lab_operating_hours`, `report_contact_info` (empty defaults).
- **`2026_12_25_006_single_lab_removal.sql`** (after exporting `test_centers` rows to `database/archive/2026-12-25_test_centers_backup.sql`)
  - Drop FKs + columns `appointments.test_center_id`, `users.test_center_id`; `DROP TABLE test_centers`.
  - Delete `centers.view`, `centers.manage` permissions + grants; neutralise `test_center` accounts (revoke tokens, `status='inactive'`, `deleted_at=NOW()`, reassign to an inert `disabled` role or delete `test_center` role if unreferenced); remove role from constants.
- **`2026_12_25_007_price_list_import.sql`** — generated from CSV (Phase 2).
- Update `database/schema.sql` to the final shape (so fresh installs = post-migration state) and `database/seeders.sql` (no test_centers, no test_center role/users, no `test_center_id` in inserts, new settings keys; demo tests remain but as `incomplete`). Fresh install path marks schema migrations as applied.
- Update `deploy/deploy-hostinger-staging.sh`: replace hard-coded 001/003 block with a loop over `database/migrations/*.sql` skipping those already in `schema_migrations`; verify with `bash deploy/build-hostinger.sh`.

### Phase 2 — PricingService, test API and price-list import

**New `backend/services/PricingService.php`** (single source of truth):
- `DEFAULT_MARKUP_PERCENT = 50.0`, `MIN_PROFIT_MARGIN_PERCENT = 20.0`.
- `compute(array $input, ?array $existing = null): array` → returns `net_amount, standard_amount, markup_percent, selling_amount, discount_amount, discount_percent, profit_amount, profit_margin_percent, pricing_status, discount_available, selling_above_standard, margin_valid, warnings[], errors[]`.
  - `selling = net × (1 + markup/100)` (round 2dp) unless a manual selling override is supplied → then derive markup and validate.
  - `profit = selling − net`; `margin = profit / selling × 100`; `discount = max(0, standard − selling)`; `discount% = standard > 0 ? discount / standard × 100 : 0`. Both equal → 0; selling > standard → discount 0 + `selling_above_standard` warning (never negative). `standard` NULL/0 handled safely.
  - `pricing_status`: `incomplete` (no net / net ≤ 0), `below_minimum_margin` (margin < 20), else `valid`.
- `assertPublishable(array $computed, string $status): void` → 422 when activating without `valid` margin; also 422 when saving any priced test whose margin < 20 (`errors` on `markup_percent` / `selling_amount`). Tests that remain `incomplete` may still be saved for non-pricing edits but cannot be set `active` if currently inactive.
- `enrichTest(array $row): array` / `adminFields` / `publicFields` helpers so output shapes are consistent everywhere.

**Modify:**
- `backend/services/TestService.php`
  - `publicTests` (L28) / `publicTest` (L90): add `standard_amount`, `discount_amount`, `discount_percent` (stored or computed) to the explicit SELECT — **never** `net_amount`, `markup_percent`, `profit_*`, `pricing_status`.
  - `adminTests` (L270): add filters `pricing_status`, `no_discount`, `above_standard`, `margin_below`; return pricing columns; sort options.
  - `adminTestCreate` (L323) / `adminTestUpdate` (L353): run `PricingService::compute` + validation, persist all pricing columns; accept `selling_amount` as alias of `price`.
  - New `adminBulkPricing(array $ids, float $markupPercent, array $actor): array` — transaction; recompute per test with `net_amount`; skip & report rows without cost or whose margin would fail; audit log `tests.bulk_pricing`.
  - New `publicCartQuote(array $testIds, array $packageIds): array` — current selling/standard/discount + availability flags for the cart.
- `backend/controllers/AdminTestController.php`
  - `validateTestPayload` (L64): numeric checks for net/standard/markup/selling; pricing fields only accepted with `pricing.manage`.
  - `tests()` / `testShow()`: strip pricing columns unless user has `pricing.view` (add `Auth::hasPermission(string)` helper in `backend/helpers/Auth.php` if missing).
  - New `bulkPricing()` (`POST /admin/tests/bulk-pricing`, `pricing.manage`).
- `backend/routes/api.php`: register bulk-pricing (and other routes below).
- `backend/helpers/Constants.php`: pricing status labels; status order for new statuses; remove `test_center` from `ROLES` / `STAFF_ROLES`.

**Price-list import:**
- `database/data/suburban_price_list_2023.csv` — transcribe all 61 rows from the two photos: `sr_no, test_code, test_name, commercial_group, sheet_discount_percent, standard_amount, sheet_discount_amount, net_amount, category, sample_type, report_turnaround_hours`. Clean OCR artifacts (`CB057~` → `CB057`, etc.). Any unreadable cell → leave the row out and list it in the report rather than guessing.
- `backend/scripts/import_price_list.php` — CLI: validates every row (`standard = sheet_discount_amount + net` ±0.01; `sheet_discount_amount ≈ standard × pct` ±0.02), checks code regex `[A-Za-z0-9_-]+`, derives selling at 50% markup via `PricingService` (all become `valid`, 33.33% margin), emits `database/migrations/2026_12_25_007_price_list_import.sql` (INSERT IGNORE categories, upsert tests by code). `--apply` option to run against local DB.
- Add new categories as needed (e.g. Microbiology & Culture, Molecular Diagnostics, Histopathology) alongside the existing 5; sample type and TAT derived from test name/category — documented as derived, editable by admin.
- `backend/scripts/qa_pricing_test.php` — dependency-free CLI assertions of the formulas/examples in the brief (100/250 → 150/100/40%/50/33.33/valid; 500/600; 1000/2000; equal; above standard; markup 20 vs 25 vs 50).

### Phase 3 — Single-lab removal (backend + UI)

- Delete `backend/services/TestCenterService.php`, `backend/controllers/AdminTestCenterController.php`, their routes, `PublicController::testCenters` + `meta.test_centers`, `src/pages/admin/AdminTestCentersPage.jsx`, its route in `src/App.jsx`, nav item in `src/layouts/AdminLayout.jsx`.
- Remove every `test_center_id` / centre label from: `AppointmentService` (validate L10-33, create L35-288, slot/daily checks L106-132, detail/list/track/reschedule), `AdminAppointmentController` (role scoping L7-36 etc.), `SettingsService` (`slotAvailability` L269 → global capacity), `DashboardService` (staff count), `UserService`/`AdminUserController` (centre field), `AuthController`, `AdminAppointment*`/`PatientAppointment*`/`TrackPage`/`AdminUsersPage`/`BookAppointmentPage`/`HomePage` (N test centers)/`src/lib/brand.js`.
- `AdminUsersPage` role dropdown: only active roles (no test_center / disabled).

### Phase 4 — Home collection backend

- `backend/services/AppointmentService.php`
  - `validateBookingInput`: drop `test_center_id`; add `contact_name`, `contact_mobile`, `alternate_mobile`, address parts, `latitude`, `longitude` rules; `pincode` regex `^[1-9][0-9]{5}$`.
  - `create`: require flat, area, city, state, pincode + contact_mobile for `home_collection`; compose readable `collection_address` summary; snapshot `collection_fee`; validate blocked date **inside the transaction** (re-check alongside the existing `FOR UPDATE` slot lock); global daily capacity; store snapshot pricing columns into `appointment_tests`; error copy without "centre".
  - Reschedule (existing update path): accept date/slot, re-run capacity/blocked-date/duplicate checks, write status history + in-app notification.
  - Status flow: allow new transitions `collection_agent_assigned → collector_on_the_way → collector_arrived → sample_collected` (keep existing `sample_collection_pending` / `quality_check`); append `appointment_status_history` with `changed_by_user_id` every time; collection_staff may move **own assigned** bookings to on-the-way / arrived / collected (via existing status endpoint with scoped allowance or sample endpoint).
  - Notifications (`notifyUser`) on: collector assigned, reschedule, cancellation, collection completed, report ready (check/add missing).
- `backend/services/SettingsService.php`
  - Add `lab_operating_hours`, `report_contact_info` to `EDITABLE_KEYS` + validation (`lab_operating_hours` in PUBLIC_KEYS).
  - `slotAvailability($date)` (no centre): return `blocked: bool`, `blocked_reason`; `available=false` when blocked. Add `blockedDates()` CRUD (`listBlockedDates`, `createBlockedDate`, `deleteBlockedDate`, validate YYYY-MM-DD + unique, `>= today`).
- `backend/controllers/AdminSettingsController.php` (+ routes): `GET/POST/DELETE /admin/blocked-dates` (uses `settings.view` / `settings.manage`).
- `backend/controllers/AdminAppointmentController.php` (+ `AppointmentService`): `GET /admin/home-collections` — home-collection list with columns Booking ID, Customer, Mobile, Address, Tests summary, Collection Date, Slot, Collector, Payment, Status; filters date range/status/collector/payment/unassigned; reuses `findDetailed` shape. `PUT /admin/appointments/{id}/reschedule` if not already distinct from update (verify existing reschedule modal endpoint and formalise).
- `backend/controllers/AdminSampleController.php` / `SampleService.php`: extend `GET /admin/collection-staff` to include status + assigned/pending/completed counts + upcoming; handover (`received_at_lab`) accepts `handover_notes`, sets `handed_over_at/by`.
- `backend/controllers/PublicController.php`: `POST /public/cart/validate` (rate-limited, calls `publicCartQuote`); remove `test-centers` route.

### Phase 5 — Customer frontend

- **Cart** — new `src/context/CartContext.jsx` (localStorage `avinya_cart_v1`; add/remove/clear; re-validate via `/public/cart/validate`); wrap provider in `src/main.jsx`; header cart button + count in `src/layouts/PublicLayout.jsx`; new `src/pages/public/CartPage.jsx` at `/cart` (items with PriceBlock, remove, totals, "Add more tests" → `/tests`, primary "Continue to booking" → `/book`).
- **Add to cart** on `TestsPage`, `TestDetailPage`, `PackagesPage`, `PackageDetailPage` (and HomePage popular cards).
- **Pricing display** — new `src/components/common/PriceBlock.jsx`: selling price prominent; `<del>` standard + "X% off" badge only when discount > 0; no negative discount. Used on catalogue, detail, packages, cart, checkout summary, patient booking detail, admin booking detail. Remove "Demo catalogue price" microcopy (`HomePage.jsx:44`, `TestDetailPage.jsx:102`).
- **Checkout** — `src/pages/public/BookAppointmentPage.jsx`: reads cart (deep links `?test=` / `?package=` add to cart), removes centre `<select>`, structured address inputs + PIN validation + optional "Use my location" (navigator.geolocation, stores lat/lng), alternate contact, blocked-date handling from `/public/time-slots`, fee from settings, confirmation clears cart and navigates to `/account/appointments/:id` (existing).
- `src/pages/public/HomeCollectionPage.jsx`: swap image to `sample-collection-tube.jpg` (so the blood-draw frame exists only as the hero asset); remove centre wording.
- `ProgressTracker.jsx`: include the two new statuses.
- `src/pages/patient/PatientAppointmentDetailPage.jsx`: show structured address, collector, new statuses, per-line selling/standard.

### Phase 6 — Admin frontend

- **Pricing calculator** in `src/pages/admin/AdminTestsPage.jsx` modal (gated by `pricing.manage`): inputs Net, Standard, Markup % (default 50), Selling; live computed Discount, Discount %, Profit, Profit Margin %, Status pill (green ≥20% / red <20% / warning above standard / green discount available); formulas printed below the calculator. Selling touched → margin validated; Net/Markup change → Selling recomputes. Backend remains the authority (422 field errors shown via existing `getFieldErrors`).
- **New `src/pages/admin/AdminPricingPage.jsx`** at `/admin/pricing` (`pricing.view`): table Test Name, Net, Standard, Selling, Discount %, Profit, Margin, Status; filters valid / below 20% / no discount / above standard / incomplete; row edit modal (same calculator); checkbox bulk markup update (`POST /admin/tests/bulk-pricing`) with preview + skipped report.
- **New `src/pages/admin/AdminHomeCollectionsPage.jsx`** at `/admin/home-collections`: collections table per brief 4.4, filters, assign/reassign collector, status actions, reschedule, cancel.
- **New `src/pages/admin/AdminCollectorsPage.jsx`** at `/admin/collectors`: collectors with status, counts; create via `POST /admin/users` (collection_staff), edit, activate/deactivate, view their collections.
- **`AdminSettingsPage.jsx`**: lab operating hours, report contact info, Holidays / unavailable dates panel beside time slots.
- **`AdminDashboardPage.jsx` + `DashboardService`**: cards = Total Tests, Total Bookings, Today's Bookings, Upcoming Home Collections, Pending Collections, Completed Collections, Samples Received, Reports Ready, Total Revenue, Pricing Issues, Tests Below Minimum Margin (pricing cards only for `pricing.view`; keep collection-staff variant + existing charts; cards link to filtered pages).
- Update `AdminLayout.jsx` nav (Pricing, Home Collections, Collectors; drop Test Centers), routes in `src/App.jsx`, appointment pages (`AdminAppointmentsPage`, `AdminAppointmentDetailPage`, `AdminAppointmentNewPage`): no centre, structured address, per-line pricing, new statuses.
- CSS in `src/styles/app.css` / `extra.css` for new tables, calculator states, badges.

### Phase 7 — Hero redesign (`src/pages/public/HomePage.jsx` + new `src/styles/hero.css`)

- Two-column desktop hero; content: eyebrow (keep brand tone), H1 **"Quality Diagnostics. Right at Your Doorstep."**, lead text **"Book your diagnostic tests online and let our trained professionals collect your samples from the comfort of your home."**, primary **"Book a Test" → `/book`**, secondary **"Explore Tests" → `/tests`**, service indicator **"Convenient Home Sample Collection"**. Remove the search box/quick chips/trust-tile clutter and the "N test centers" line from the hero (search stays reachable via `/tests`).
- Right visual: new dedicated asset `public/images/hero/home-sample-collection-hero.jpg` — a fresh crop of storyboard frame 2 (phlebotomist drawing blood), used **only** here; delete the now-unused `public/images/diagnostics/sample-collection-draw.jpg`. Keep a subtle "Illustrative visual" note (brand-governance honesty; no fake facility claim).
- Floating info card (home collection / booking indicators), soft background shapes in brand palette (`--brand-*` tokens), rounded corners, subtle shadows.
- Animations: pure CSS keyframes + small `useEffect`/IntersectionObserver reveal hook — heading reveal, text fade-in, staggered CTAs, image reveal, gentle float on info card, button hovers; `transform/opacity` only (no layout shift); `@media (prefers-reduced-motion: reduce)` disables everything. **No GSAP install** (not present; brief says use existing library / no unnecessary deps).
- Responsive: 1440 two-column; 1280 tighter; 768 adjusted columns, no overlap; 390 stacked, prominent CTA, image cropped with `object-fit`, no horizontal scroll, elements inside viewport, ≥44px touch targets.

### Phase 8 — Notifications & security pass

- In-app notifications for the brief's events (booking confirmation exists; add/verify collector assignment, scheduling confirmation, reminder on reschedule, collection completed, report ready, cancellation). Do **not** add email/SMS stubs that pretend to send.
- Review that every new endpoint calls `Auth::requirePermission` / ownership checks; pricing endpoints gated by `pricing.view` / `pricing.manage`; public responses stripped of internal pricing; reports stay private (existing `ReportService` ownership checks untouched).
- Update `API_DOCUMENTATION.md` and `README.md` for new/removed endpoints and migration runner.

### Phase 9 — QA and reports

- PHP lint all `backend/**/*.php`; `php backend/scripts/qa_pricing_test.php`; `npm run build`; `bash deploy/build-hostinger.sh`.
- Apply migrations to local MySQL (`avinya_diagnostics`) with backup/export first; verify row counts before/after (tests 10 → 71, appointments preserved, test_centers gone).
- `agent-browser` E2E + screenshots (desktop 1440/1280, tablet 768, mobile 390) covering brief 12.1–12.4: pricing cases, public API leak check, home-collection booking + PIN invalid + blocked date + full slot + status flow + report access + cancel, hero before/after, console errors, reduced motion, regression of auth/catalogue/admin/booking/payments/reports/tracking.
- Write `IMPLEMENTATION_REPORT.md`, refresh `QA_REPORT.md`, write `HERO_SECTION_QA_REPORT.md`; screenshots under `docs/qa/hero-after/` and `docs/qa/qa/`.

### Phase 10 — Git & deployment check

- Logical commits on the feature branch (docs/migrations → pricing → home collection → customer UI → admin UI → hero → QA docs), review `git diff`, remove unused assets/code, merge to `main`, push `origin main` (report if auth blocks it).
- Verify no `.env`/credentials committed; verify staging URL (note: trycloudflare tunnel points at the local dev server — confirm it serves the new build; if unreachable document that and rely on local QA + release build).

## 4. Key files

**New:** `backend/services/PricingService.php` · `database/data/suburban_price_list_2023.csv` · `database/migrations/2026_12_25_00{4,5,6,7}_*.sql` · `database/archive/2026-12-25_test_centers_backup.sql` · `backend/scripts/import_price_list.php` · `backend/scripts/qa_pricing_test.php` · `src/context/CartContext.jsx` · `src/pages/public/CartPage.jsx` · `src/components/common/PriceBlock.jsx` · `src/pages/admin/AdminPricingPage.jsx` · `src/pages/admin/AdminHomeCollectionsPage.jsx` · `src/pages/admin/AdminCollectorsPage.jsx` · `src/styles/hero.css` · `public/images/hero/home-sample-collection-hero.jpg` · docs: `PROJECT_AUDIT.md`, `IMPLEMENTATION_PLAN.md`, `SKILLS_AUDIT.md`, `HERO_SECTION_AUDIT.md`, `IMPLEMENTATION_REPORT.md`, `HERO_SECTION_QA_REPORT.md`.

**Modified (backend):** `helpers/Constants.php`, `helpers/Auth.php`, `routes/api.php`, `services/TestService.php`, `services/AppointmentService.php`, `services/SettingsService.php`, `services/DashboardService.php`, `services/SampleService.php`, `services/UserService.php`, `controllers/AdminTestController.php`, `controllers/AdminAppointmentController.php`, `controllers/AdminSettingsController.php`, `controllers/AdminSampleController.php`, `controllers/AdminUserController.php`, `controllers/PublicController.php`, `controllers/AuthController.php`.

**Modified (frontend):** `src/main.jsx`, `src/App.jsx`, `src/lib/api.js`, `src/layouts/{PublicLayout,AdminLayout}.jsx`, `src/pages/public/{HomePage,TestsPage,TestDetailPage,PackagesPage,PackageDetailPage,BookAppointmentPage,HomeCollectionPage,AboutPage,TrackPage}.jsx`, `src/pages/patient/{PatientAppointmentDetailPage,PatientAppointmentsPage}.jsx`, `src/pages/admin/{AdminTestsPage,AdminAppointmentsPage,AdminAppointmentDetailPage,AdminAppointmentNewPage,AdminDashboardPage,AdminSettingsPage,AdminUsersPage}.jsx`, `src/components/common/{ProgressTracker,IllustrativeImage}.jsx`, `src/styles/{app.css,extra.css}`.

**Deleted:** `backend/services/TestCenterService.php`, `backend/controllers/AdminTestCenterController.php`, `src/pages/admin/AdminTestCentersPage.jsx`, `public/images/diagnostics/sample-collection-draw.jpg`.

**Modified (data/deploy/docs):** `database/schema.sql`, `database/seeders.sql`, `deploy/deploy-hostinger-staging.sh`, `API_DOCUMENTATION.md`, `README.md`.

## 5. Verification highlights

- Pricing: 100/250 → 150 / discount 100 (40%) / profit 50 / margin 33.33 / valid; 500/600 → selling 750 > standard, discount 0 + warning; 1000/2000 → 1500 / 500 (25%) / 500 / 33.33; standard = selling → 0%; selling > standard → no negative discount; markup 20% → margin 16.67 blocked 422, 25% → 20.00 valid boundary, 50% → 33.33; bulk update recalculates + validates; `GET /api/public/tests`, `/tests/{id}`, `/public/home`, `/public/packages`, `/public/cart/validate` contain **no** `net_amount|markup|profit|margin`; CRM/technician get 403 on pricing manage and don't see cost columns; totals identical across catalogue, cart, booking, invoice.
- Home collection: 1 and multi-test booking; valid structured address; invalid PIN rejected; available slot accepted; inactive/past/full slot rejected; blocked/holiday date rejected; admin confirm → assign collector → on the way → arrived → collected → received at lab (handover note) → report ready → patient report access; reschedule (capacity + holiday checks) and cancel; collector can only touch own bookings; status history has user + timestamp.
- Hero: before/after screenshots at 1440/1280/768/390; image loads (`naturalWidth>0`); `Book a Test` → `/book`, `Explore Tests` → `/tests`; 0 console/network errors; no horizontal overflow; no CLS from animation; `prefers-reduced-motion` check; keyboard focus visible.
- Regression: login/register, catalogue + detail, packages, admin pages, booking, simulated payment, invoices, report upload/publish/download, public tracking, mobile nav.
- Build/lint: PHP lint clean, pricing test script passes, `npm run build` passes, `deploy/build-hostinger.sh` produces release with new migrations.

## 6. Assumptions & risks

1. **Existing 10 tests have no cost data** → left active, flagged `incomplete`; they cannot be re-activated/published with new pricing until Net Amount is entered. No invented net amounts.
2. **Sheet mapping:** "Standard Price" → `standard_amount`, "Net Amount" → `net_amount`; sheet discount columns are provenance only. Prices sold = Net × 1.50 (all 61 pass the 20% margin at 33.33%). Category/sample type/TAT are derived and admin-editable.
3. **Hero photo:** no image-generation tool is available, so the hero uses a new dedicated crop of the existing storyboard blood-draw frame; if a brand-new photograph is mandatory, the user must supply it.
4. **Multi-centre removal is invasive** (305 refs): mitigate with complete grep sweeps, global slot capacity tests, and the `schema_migrations` runner; pre-003 copies of the deploy script must not re-apply 003 on old DBs.
5. **Fresh-install vs upgrade parity** (`schema.sql`/`seeders.sql` vs migrations 004–007) must be tested by importing into a scratch database.
6. **No payment gateway / email / SMS / WhatsApp configured** → existing simulated online payment and in-app notifications only; reported, not faked.
7. Staging is a cloudflared tunnel to the local dev server; if it is down at QA time, use `127.0.0.1:5173` and say so in the reports.
8. Transcribing 61 rows from photos risks OCR errors → arithmetic self-check + documented omissions instead of guesses.
