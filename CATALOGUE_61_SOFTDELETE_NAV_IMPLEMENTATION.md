# CATALOGUE 61 TESTS · HOME COLLECTION · SOFT DELETE ALL MODULES · NAVBAR FIX · ADMIN BOOKING — Implementation

**Date:** 26 December 2026
**Scope:** Final catalogue = the 61 supplied tests, all available for home collection; soft delete across every module; navbar overlap fix; Admin & Super Admin can place appointments (and use every admin module).

---

## 1. Catalogue: exactly the 61 supplied tests, all home-collection enabled

**Migration `2026_12_26_011_catalogue_61_tests.sql`**

1. **Adds the 61st supplied test — `CB234` Vitamin B12** (printed row SR 56 on the price list, all price cells blank):
   - Added as an **unpublished incomplete draft**: `status='inactive'`, `pricing_status='incomplete'`, `price=0`, `net_amount=NULL`, `standard_amount=NULL`, `markup_percent=50`, `home_collection_available=1`.
   - No price was invented. Enter the real Net & Standard Amount in **Admin → Lab Tests → Edit** and set Active to publish (verified on the QA clone: Net 200 / Standard 400 → Selling ₹300, margin 33.33%, discount 25%, becomes publicly visible).
   - Category/sample/TAT are not printed on the sheet: `Biochemistry`, `Blood (serum)`, `48h` (same derivation convention as the imported list; editable in admin).
2. **Every lab test is home-collection available:** `UPDATE tests SET home_collection_available = 1` for all non-deleted tests. Fixes the 6 tests previously flagged 0 (`PR161`, `CY005`, `VDC1658`, `VDC1544`, `VDC1659`, `VDC1660`). Home Collection page now lists all active tests.
3. **Keep only the supplied 61 tests:** any non-deleted test whose code is not in the supplied 61-code list is **soft-deleted** (`deleted_at` set, status inactive) — generic safety net; demo tests were already soft-deleted by migration 010.

**Live result:** **61 visible tests** in admin (60 active + 1 CB234 incomplete draft) · **60 public active tests** · **61/61 home collection = Yes** · 7 active categories · 0 active packages · 10 demo tests soft-deleted.

## 2. Soft delete for all modules

**Migration `2026_12_26_012_soft_delete_remaining_modules.sql`** adds `deleted_at` (+ index) to the modules that still hard-deleted rows:

| Table | Delete behaviour now |
|---|---|
| `faqs` | `faqDelete` sets `deleted_at` + `status='inactive'`; admin + public FAQ lists and `faqFind` filter `deleted_at IS NULL` |
| `time_slots` | `slotDelete` soft-deletes + inactive; admin slots, `slotFind`, booking/reschedule slot checks (`AppointmentService`) and `slotAvailability` filter `deleted_at IS NULL`; recreating a removed label **restores** the soft-deleted slot (unique label safe); renaming to a removed label frees it |
| `collection_blocked_dates` | `deleteBlockedDate` soft-deletes; `isDateBlocked`, `blockedDates`, availability check filter `deleted_at IS NULL`; re-blocking a removed date **restores** the same row |
| `crm_activities` | `deleteActivity` soft-deletes; every CRM activity query (lead detail, activity list/detail, completion, dashboard counts/upcoming, next-follow-up, open counts) filters `deleted_at IS NULL` |
| `test_package_items` | `syncPackageItems` soft-deletes removed items and restores re-added ones (`ON DUPLICATE KEY UPDATE deleted_at = NULL`); public/admin package item readers + `adminTestDelete` package check filter `deleted_at IS NULL` — no more hard delete |

Already soft-deleted modules (unchanged): tests, test packages, test categories, users, collection staff, patients & family members, CRM leads, appointments (cancelled state). The only remaining `DELETE FROM` statements are operational cleanup of expired `auth_tokens` and `rate_limits` (not business modules).

`schema.sql`, `seeders.sql` and fresh installs updated & verified (see QA report).

## 3. Navbar overlap fixed

**Root cause:** `.header-inner .brand` could flex-shrink (`min-width:0`) while the brand text + 3-line tagline wrapped; logged-in (Dashboard/Logout/Book Appointment) at 1440px the brand text overflowed 31px into the “Home” link, nav content overflowed into the brand and the header grew to 114px.

**Fix (`src/styles/extra.css`, scoped to `.header-inner`):**
- Brand is non-shrinking (`flex: 0 0 auto`, `brand-lockup flex: none`) with `white-space: nowrap`; the brand tagline is hidden in the header (the slogan is already shown in the top bar) — header brand is logo + “Avinya Diagnostics”.
- Compact nav link padding/font and action buttons; `.nav` is right-aligned with real gaps; actions never shrink.
- Desktop nav collapses to the hamburger menu below **1280px** (previously 1024px, which was too narrow for 9 links + 3 buttons + brand). Mobile header gap/padding/font tuned; mobile menu now labels the staff account link “Dashboard” instead of “My Account”.

**Verified:** at 1440 / 1366 / 1280 (logged in): 41px gap brand→nav, 6px nav→actions, no overlap, nothing outside the container, header height 76px; ≤1279 hamburger; at 390px no horizontal overflow and the menu opens with all links + Dashboard + Book Appointment.

## 4. Admin & Super Admin can place appointments and do everything

**Root cause:** Admins already hold all 31 permissions (same as Super Admin — verified in live `role_permissions`), but the public booking route `/book` was guarded by `RequireAuth roles={['patient']}`, so Admin/Super Admin clicking **Book Appointment**, **Book a Test**, **Book now** or **Book this test** hit “Access denied”.

**Fix:**
- `src/App.jsx`: new `BookRoute` wrapper for `/book`. When a logged-in staff user has `appointments.create` (Admin, Super Admin, CRM), `/book` redirects to `/admin/appointments/new`, preserving `?test=` / `?package=` params. Patients still get the normal patient booking page; logged-out visitors still go to login; staff without `appointments.create` still see access denied.
- `src/pages/admin/AdminAppointmentNewPage.jsx`: preselects `test` and `package` from the query string, so “Book this test / Book now / Book package” from the public site opens the admin Create Appointment screen with that item already selected.
- `src/layouts/PublicLayout.jsx`: mobile menu account link now says “Dashboard” for staff.

**Verified:** Admin (role 2) and Super Admin (role 1) both have all 31 permissions; all 21 admin pages load for both; both created appointments via API; Lab Admin created an appointment end-to-end from the public “Book now” flow in the UI (preselected test, existing patient, date/slot) → TPL-2026-000045 created (`booked_by` = Demo Lab Admin).

## 5. Files changed / added

**Added**
- `database/migrations/2026_12_26_011_catalogue_61_tests.sql`
- `database/migrations/2026_12_26_012_soft_delete_remaining_modules.sql`
- Docs: `CATALOGUE_61_SOFTDELETE_NAV_IMPLEMENTATION.md`, `CATALOGUE_61_SOFTDELETE_NAV_QA_REPORT.md`; screenshots `docs/qa/catalogue-61-softdelete-navigation/`

**Modified**
- Backend: `backend/services/SettingsService.php` (FAQ / time slot / blocked date soft delete + filters + restore), `backend/services/TestService.php` (publicFaqs filter, package item soft sync + filters), `backend/services/AppointmentService.php` (slot lookups ignore deleted slots), `backend/services/CrmService.php` (activity soft delete + filters)
- Schema/dev: `database/schema.sql`, `database/seeders.sql`, `deploy/build-hostinger.sh` (fresh-install notes)
- Frontend: `src/App.jsx` (`BookRoute`), `src/pages/admin/AdminAppointmentNewPage.jsx` (query-param preselect), `src/layouts/PublicLayout.jsx` (mobile label), `src/styles/extra.css` (navbar layout)

## 6. Database backup & migrations

- Backup before migrations: `backups/avinya_diagnostics_20261226-004328_pre_catalogue_61_softdelete.sql.gz` (sha256 `7c68c655f80fc46648a08ac7869bab9950323c5067901fb8fa0d20b1d2d9032e`, gzip-tested).
- Migrations 011 & 012 applied to the local database; `schema_migrations` 12 rows.
- Fresh installs: schema includes the new columns; `007` + `010` + `011` data migrations applied via the deploy runner; verified fresh install = 61 visible tests (60 active + CB234 draft), 0 demo, all home collection, 7 categories, 0 active packages.
- Immediately after migration, checksums of appointments / appointment_tests / sample_collections / reports / report_files / invoices / payments / patients / crm_leads were identical. (Note: live activity observed later — a patient booking and admin status updates at 00:36–00:44 — came from concurrent use of the live dev app outside this task's QA; those records were left untouched.)
