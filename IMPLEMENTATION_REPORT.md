# IMPLEMENTATION REPORT — Pricing, Home Sample Collection, Hero Redesign & QA

**Date:** 25 December 2026
**Project:** `avinya-diagnostics` (branch `feat/pricing-homecollection-hero` → merged to `main`)
**Baseline:** `34bae37` (checkpoint branch `checkpoint/pre-pricing-homecollection-hero`)
**Approved plan:** `IMPLEMENTATION_PLAN.md`

## 1. Decisions applied (confirmed before implementation)

| Decision | Applied |
|---|---|
| Backend stack | Kept the existing Core PHP 8 + PDO API (repo has no Laravel/Composer). |
| Multi-centre layer | Removed completely (archived first; single laboratory only). |
| Suburban Diagnostics price list | Imported as real tests: 60 priced rows (row 56 CB234 is blank on the sheet → excluded, documented). |
| Cart | Added a persistent cart + `/cart` page feeding the existing `/book` wizard. |

## 2. What was delivered

### 2.1 Pricing management (server-enforced)
- **`backend/services/PricingService.php`** — single source of truth: `Selling = Net × (1 + Markup%/100)` (default 50%), `Profit = Selling − Net`, `Margin = Profit / Selling × 100`, minimum **20% gross margin**, `Discount = max(0, Standard − Selling)`, `Discount% = Discount / Standard × 100`; zero/missing standard handled safely; never a negative discount; warning when selling exceeds standard.
- **Validation:** saves with margin < 20% are rejected (422); publishing an active test without a Net Amount is rejected; legacy active tests flagged "Pricing incomplete" stay editable but their pricing can't change until a cost is entered. Enforced on individual saves, the pricing edit modal and bulk updates (transactional).
- **Storage:** `tests.net_amount, standard_amount, markup_percent, profit_amount, profit_margin_percent, discount_amount, discount_percent, pricing_status`; `tests.price` remains the Selling Amount. `appointment_tests` snapshots `standard_amount` + `discount_percent`.
- **Permissions:** new `pricing.view` / `pricing.manage` (super_admin + lab_admin only). Internal pricing fields are stripped from `/admin/tests` for other roles and are never present in any public response.
- **Admin UI:**
  - `AdminTestsPage` modal: live `PricingCalculator` (Net, Standard, Markup, Selling, Discount amount/%, Profit, Margin, validation status pill, colour indicators, formulas below the calculator; 50% default markup; recalculates on Net/Markup change; editing Selling derives markup).
  - New **`/admin/pricing`** report: columns Test, Net, Standard, Selling, Discount %, Profit, Margin, Status; filters Valid / Below 20% margin / Incomplete / No customer discount / Selling above standard; sort by margin/discount/price; per-row pricing edit; batch markup update with skipped-test report.
  - `AdminTestsPage` table adds Margin + Pricing status columns.
- **Import:** `database/data/suburban_price_list_2023.csv` (+ source photos in `database/data/source/`) → `2026_12_25_007_price_list_import.sql`; importer `backend/scripts/import_price_list.php` validates arithmetic (standard = sheet discount + net; discount ≈ standard × pct) and computes 50% markup → all 60 tests valid at 33.33% margin. Category/sample type/TAT derived; 3 new categories added (Microbiology & Culture, Molecular Diagnostics, Histopathology & Cytology). The original 10 demo tests remain as `incomplete` (no invented costs).
- **Formulas test script:** `backend/scripts/qa_pricing_test.php` — 27 assertions, all passing.

### 2.2 Single-laboratory architecture
- Archived `test_centers` rows + appointment mapping to `database/archive/2026-12-25_test_centers_backup.sql`.
- Migration `006`: neutralises `test_center` accounts (inactive, soft-deleted, inert `disabled` role), revokes tokens, deletes `centers.view/manage` + `test_center` role, drops `users.test_center_id` and `appointments.test_center_id`, drops `test_centers`.
- Removed: `TestCenterService`, `AdminTestCenterController`, `/public/test-centers`, `/admin/test-centers`, `AdminTestCentersPage`, centre picker in customer/admin booking, centre filters/columns, centre-scoped capacity and role scoping. Public tracking returns a `laboratory` block from lab settings.
- Slot and daily capacity are now global (one lab); `GET /public/time-slots` no longer accepts `test_center_id`.

### 2.3 Home sample collection workflow
- **Schema (migration 005):** structured address/contact columns on `appointments` (`contact_name, contact_mobile, alternate_mobile, address_flat/building/street/area/city/state/pincode, latitude, longitude, collection_fee`), `collection_blocked_dates`, `collector_on_the_way` / `collector_arrived` statuses, sample handover fields, `lab_operating_hours` + `report_contact_info` settings.
- **Booking validation:** home collection requires flat, area, city, state, PIN (6 digits, first digit 1–9) and mobile; alternate mobile, building, street, geolocation optional; blocked/holiday dates rejected (422); capacity + duplicate checks inside the `FOR UPDATE` transaction; collection fee snapshotted.
- **Status workflow:** Booking Confirmed → Appointment Scheduled → Collection Agent Assigned → Collector On The Way → Collector Arrived → (Sample Collection Pending) → Sample Collected → Sample Received at Laboratory → Testing In Progress → Quality Check → Report Ready → Report Delivered (+ Cancelled). Every change writes `appointment_status_history` with `changed_by_user_id` + timestamp; reschedules append a history entry.
- **Collectors:** collection staff can mark **own** bookings `collector_on_the_way` / `collector_arrived` / `sample_collected` (other statuses → 403, other bookings → 403); sample status `collected` advances the booking; `received_at_lab` records `handover_notes`, `handed_over_at`, `handed_over_by_user_id`.
- **New admin screens:** `/admin/home-collections` (Booking ID, Customer, Address, Tests, Collection date, Slot, Collector, Payment, Status + filters + assign/reassign modal, link to full booking) and `/admin/collectors` (stats, create via staff account, edit, activate/deactivate, per-collector collections link).
- **Reschedule:** `POST /admin/appointments/{id}/reschedule` (and existing edit modal) validates capacity + blocked dates and notifies the patient.
- **Settings:** lab operating hours, report contact information, and a "Holidays & unavailable dates" tab (add/remove blocked dates).
- **Notifications (in-app only):** booking confirmation, collector assignment (patient + collector), reschedule, cancellation, all status changes (incl. on-the-way, arrived, sample collected, report ready). No email/SMS/WhatsApp provider is configured, and none is claimed.
- **Lab configuration:** single `laboratory_settings` with lab name, address, contact phone, operating hours, report contact information, home collection settings, daily capacity, holidays.

### 2.4 Customer website & cart
- Persistent cart (`src/context/CartContext.jsx`, localStorage `avinya_cart_v1`), header cart icon with count, `/cart` page with server re-validation (`POST /api/public/cart/validate`), remove, totals, "Continue to booking".
- `PriceBlock` component: selling amount prominent, struck standard amount + "X% off" when a discount exists, never negative. Used on tests list, test detail, packages, package detail, home page cards, cart, checkout summary, patient appointment detail, admin appointment detail/print.
- `BookAppointmentPage`: cart-driven step 1, structured home collection form + PIN/mobile validation + optional "Use my location", blocked-date alerts, no centre picker; clears the cart on confirmation.
- `TrackPage` shows laboratory info; `HomeCollectionPage` uses the tube image (the draw frame is now hero-only); patient pages show contact/address/fee and per-item pricing.

### 2.5 Admin dashboard
- Cards: Total Tests, Total Bookings, Today's Bookings, Upcoming Home Collections, Pending Collections, Completed Collections, Samples Received, Reports Ready, Total Revenue (Paid), Pricing Issues, Tests Below Minimum Margin (pricing cards only with `pricing.view`); cards link to the relevant filtered page; existing charts unchanged.

### 2.6 Homepage hero
See `HERO_SECTION_QA_REPORT.md`. Summary: new `hero-v2` section (`HomePage.jsx` + `src/styles/hero.css`), dedicated image `public/images/hero/home-sample-collection-hero.jpg` (new crop of the approved storyboard), brief copy, CTAs `/book` and `/tests`, service indicator, floating card, CSS-only animations with `prefers-reduced-motion` support.

### 2.7 Database & deployment
- Migrations `2026_12_25_004` → `007` added, tracked in a new `schema_migrations` table.
- `database/schema.sql` and `database/seeders.sql` updated to the final single-lab shape (fresh install verified in a scratch database: 35 tables, 70 tests, 30 appointments, 32 users, no `test_center` role).
- `deploy/deploy-hostinger-staging.sh` now runs pending migrations via `schema_migrations` (with legacy bootstrap; 003 is never re-applied after single-lab removal). `deploy/build-hostinger.sh` also ships `database/data` and `database/archive`; release build verified (2.8 MB, includes hero image and migrations 004–007).

## 3. Files changed (high level)

- **New:** `backend/services/PricingService.php`, `backend/scripts/import_price_list.php`, `backend/scripts/qa_pricing_test.php`, `database/data/*`, `database/archive/*`, `database/migrations/2026_12_25_00{4,5,6,7}_*.sql`, `src/context/CartContext.jsx`, `src/lib/pricing.js`, `src/components/common/{PriceBlock,PricingCalculator}.jsx`, `src/pages/public/CartPage.jsx`, `src/pages/admin/{AdminPricingPage,AdminHomeCollectionsPage,AdminCollectorsPage}.jsx`, `src/styles/hero.css`, `public/images/hero/home-sample-collection-hero.jpg`, and docs (`PROJECT_AUDIT.md`, `IMPLEMENTATION_PLAN.md`, `SKILLS_AUDIT.md`, `HERO_SECTION_AUDIT.md`, `IMPLEMENTATION_REPORT.md`, `QA_REPORT.md`, `HERO_SECTION_QA_REPORT.md`).
- **Modified (backend):** `helpers/{Constants,Auth}.php`, `routes/api.php`, `services/{Test,Appointment,Settings,Dashboard,Sample,User}Service.php`, `controllers/{AdminTest,AdminAppointment,AdminSettings,AdminSample,AdminUser,Public,Auth}Controller.php`.
- **Modified (frontend):** `main.jsx`, `App.jsx`, `lib/brand.js`, `layouts/{PublicLayout,AdminLayout}.jsx`, `components/common/ProgressTracker.jsx`, public pages (`HomePage`, `TestsPage`, `TestDetailPage`, `PackagesPage`, `PackageDetailPage`, `BookAppointmentPage`, `HomeCollectionPage`, `ServicesPage`, `TrackPage`), patient pages (`PatientAppointmentsPage`, `PatientAppointmentDetailPage`), admin pages (`AdminTestsPage`, `AdminDashboardPage`, `AdminSettingsPage`, `AdminAppointmentNewPage`, `AdminAppointmentDetailPage`, `AdminAppointmentsPage`, `AdminUsersPage`), `styles/extra.css`.
- **Deleted:** `backend/services/TestCenterService.php`, `backend/controllers/AdminTestCenterController.php`, `src/pages/admin/AdminTestCentersPage.jsx`, `public/images/diagnostics/sample-collection-draw.jpg`.
- **Data/deploy/docs:** `database/schema.sql`, `database/seeders.sql`, `deploy/build-hostinger.sh`, `deploy/deploy-hostinger-staging.sh`, `API_DOCUMENTATION.md`, `README.md`; previous reports archived to `docs/archive/`.

## 4. Git commit hashes (feature branch)

| Commit | Message |
|---|---|
| `a9247d6` | docs: archive previous reports and add current audit, plan, skills and hero audits |
| `be6608e` | feat(db): add pricing fields, home collection fields and single-lab migrations |
| `8c26c5b` | feat(pricing): add PricingService, 50% markup / 20% margin validation and imported price list |
| `d138fae` | feat(api): home collection workflow, collectors, blocked dates and single-lab cleanup |
| `0d003b7` | feat(frontend): add cart, customer pricing display and home collection checkout |
| `346289d` | feat(admin): pricing calculator & report, home collections, collectors and dashboard metrics |
| `8880203` | feat(hero): redesign homepage hero with dedicated image and reduced-motion animations |

Final documentation commit follows on `main`; merge/push commands and results are recorded below.

## 5. Deployment notes

- **Hostinger:** release package builds cleanly (`bash deploy/build-hostinger.sh`). No Hostinger credentials are available in this environment, so the live Hostinger deploy was not executed; migrations are ready for the staging deploy script.
- **Staging URL:** `https://ethernet-guests-geographic-montreal.trycloudflare.com/` is a Cloudflare quick tunnel to the local dev servers; it served the updated build during browser QA (while the local machine/tunnel stay up).
- **Merged & pushed:** `feat/pricing-homecollection-hero` fast-forward merged to `main`; final commit `d49a1b1` was pushed to `origin main` (`34bae37..d49a1b1`, exit 0). The baseline is preserved on `checkpoint/pre-pricing-homecollection-hero`.
