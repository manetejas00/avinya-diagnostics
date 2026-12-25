# CATALOGUE 61 TESTS · SOFT DELETE · NAVBAR · ADMIN BOOKING — QA Report

**Date:** 26 December 2026
**Environment:** macOS · PHP 8.6.1 · MySQL 8.0.46 · Vite 5.4.21 · `agent-browser` 0.27.0
**Test setup:** migrations 011/012 dry-run on a scratch copy first, then applied to the live DB after a verified backup. All mutating QA (admin booking, soft-delete tests, CB234 publish) ran on a **clone** (`avinya_final_qa`, QA API `:8001`, QA Vite `:5174`). Clone dropped and QA servers stopped afterwards.

## 1. Summary

| Area | Result |
|---|---|
| PHP lint (all backend files) | ✅ 0 errors |
| Existing checks (`qa_pricing_test`, `qa_import_test`) | ✅ 27/27, 41/41 |
| Production + Hostinger release build | ✅ pass (release 3.0 MB includes migrations 011/012) |
| Fresh-install parity (schema + seeders + 007 + 010 + 011) | ✅ 61 visible tests (60 active + CB234 draft), 61/61 home collection, 0 demo, 7 categories, 0 active packages, 5 soft-delete columns, 12 migrations |
| Live catalogue after migrations | ✅ 61 visible tests (60 active + CB234 draft), 61/61 home collection, 12 migrations |
| Data safety | ✅ checksums identical immediately after migrations; subsequent live activity was external (see §4) |

## 2. Checks performed

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | **61 supplied tests only** | ✅ | Admin `/admin/tests` → total **61** (60 active + CB234 inactive incomplete draft); public `/public/tests` → **60**; demo codes (`HEM-001`, `BIO-001…004`, `END-001…003`, `URN-001`, `SER-001`) count = 0. Migration 011 also soft-deletes any non-supplied code. |
| 2 | **CB234 Vitamin B12 added as 61st test (draft, no invented price)** | ✅ | Admin shows `CB234 · Vitamin B12 · inactive · incomplete · hc=1 · price 0 · net NULL · standard NULL`. On the QA clone, editing CB234 with Net 200 / Standard 400 → Selling ₹300, margin 33.33%, status active; public detail returns ₹300, standard ₹400, 25% off. |
| 3 | **All lab tests home-collection available** | ✅ | Live: 61/61 `home_collection_available = 1`; public `/public/tests?home_collection=1` total = 60 (all active tests); previously-0 tests (PR161, CY005, 4× VDC biopsies) now enabled. |
| 4 | **Soft delete — FAQs** | ✅ | API create → delete: absent from `/admin/faqs` and `/public/faqs`; DB row still exists with `deleted_at` set and `status='inactive'`. UI delete on `/admin/faqs`: row removed (10 → 9), toast “FAQ deleted.”, DB keeps row 1 with `deleted_at` set. |
| 5 | **Soft delete — time slots** | ✅ | Create slot → delete → absent from `/admin/time-slots` and `/public/time-slots?date=…`; DB row remains with `deleted_at`. Re-creating same label restores the same id (7) with new values. `slotDelete` still blocks slots used by appointments. |
| 6 | **Soft delete — blocked dates** | ✅ | Create 2027-01-15 → delete → absent from `/admin/blocked-dates`, `/public/time-slots?date=2027-01-15` shows `blocked: false`; row remains with `deleted_at`. Re-blocking the same date restores the same id (3). |
| 7 | **Soft delete — CRM activities** | ✅ | Created follow-up on lead 3 → deleted → lead detail activities exclude it; repeat delete → 404; DB row remains with `deleted_at` set. Activity list/dashboard queries filter deleted rows. |
| 8 | **Soft delete — package items + package** | ✅ | Create package with tests [11,12] → update to [11]: package shows 1 item, DB keeps both rows with test 12 `deleted_at` set; re-add test 12 restores it (2 items); soft-delete package sets `deleted_at` + inactive. No hard `DELETE FROM test_package_items` remains. |
| 9 | **Soft delete — test** | ✅ | Created `QA-DEL-001` → delete → removed from admin list; DB row exists with `deleted_at` set, status inactive (existing soft-delete behaviour confirmed). |
| 10 | **Soft delete code audit** | ✅ | Remaining `DELETE FROM` statements in backend are only `auth_tokens`/`rate_limits` cleanup (infrastructure, not modules). All module delete endpoints soft-delete. |
| 11 | **Navbar overlap fixed — desktop** | ✅ | Before (logged-in 1440): brand text overflowed 31px into “Home”, header 114px. After: 1440/1366/1280 → brand→nav gap 41px, nav→actions gap 6px, no overlap, no container overflow, header 76px, no tagline in header (slogan remains in the top bar). Screenshots `00-nav-before-loggedin-1440.png` vs `03-navbar-fixed-desktop.png`. |
| 12 | **Navbar — responsive & mobile menu** | ✅ | ≤1279px hamburger; 390px: no horizontal overflow (`scrollWidth == innerWidth`), header 62px, hamburger opens menu with Home, About, Services, Tests, Packages, Home Collection, Track, FAQs, Contact, Cart, Dashboard, Book Appointment. Screenshot `04-mobile-navbar-menu.png`. |
| 13 | **Admin & Super Admin have all permissions** | ✅ | Live `role_permissions`: role 1 (super_admin) = 31/31 permissions, role 2 (lab_admin) = 31/31 (incl. `appointments.create`). `/auth/me` for both returns 31 permissions + `appointments.create`. |
| 14 | **Admin & Super Admin can access every admin module** | ✅ | Route sweep on QA Vite as both roles: all 21 admin pages (`/admin`, appointments, home-collections, samples, reports, payments, CRM overview/leads/activities, tests, pricing, packages, categories, patients, collectors, users, settings, faqs, contact-messages, audit-logs, appointments/new) load with no “Access denied”. |
| 15 | **Admin & Super Admin can place appointments** | ✅ | API: Lab Admin created TPL-2026-000043 (patient 5) and Super Admin created TPL-2026-000044 (patient 6) — both `booking_confirmed`, `booked_by` roles 2 and 1. UI: Lab Admin clicked **Book now** on a public test card → redirected to `/admin/appointments/new?test=11` with Anti CCP preselected (₹815.85) → selected patient, date, slot → created **TPL-2026-000045** (`booked_by` Demo Lab Admin, role 2). Screenshots `01-admin-new-appointment-prefilled.png`, `02-admin-created-appointment.png`. |
| 16 | **Staff booking redirects preserve context; patients unchanged** | ✅ | Super Admin clicking header “Book Appointment” → `/admin/appointments/new`; `/book?package=1` → `/admin/appointments/new?package=1`. Patient (`patient1`): `/tests` → add to cart → `/book` shows “1. Your selection” step (no redirect, no access denied); `/account` loads normally. |
| 17 | **Console / runtime errors** | ✅ | 0 console error entries across public, admin sweep, booking, FAQ and mobile flows. |
| 18 | **Fresh install** | ✅ | schema.sql + seeders.sql + 007 + 010 + 011 → 61 visible tests (60 active + CB234), 61/61 home collection, 0 demo left, 7 active categories, 0 active packages, 5 soft-delete columns present, 12 migrations. |

## 3. Backup & live state

- Backup before migrations: `backups/avinya_diagnostics_20261226-004328_pre_catalogue_61_softdelete.sql.gz` (sha256 `7c68c655f80fc46648a08ac7869bab9950323c5067901fb8fa0d20b1d2d9032e`).
- Live catalogue after migration: 61 visible tests (60 active + CB234 draft), 61/61 home collection enabled, 7 active categories, 0 active packages, 10 demo tests soft-deleted, 12 migrations.
- Immediately after applying migrations 011/012, checksums of `appointments`, `appointment_tests`, `sample_collections`, `reports`, `report_files`, `invoices`, `payments`, `patients`, `crm_leads` were **IDENTICAL** to the pre-migration snapshot.

## 4. Note on concurrent live activity

During the QA window the live dev app (`:5173` → `:8000`) was also used by another project session/user: a patient booking (`TPL-2026-000042`, created 00:37) and admin status/payment updates on existing appointments (00:41–00:44) appear in the live database. Those records were **not** produced by this task's QA (which ran entirely on the clone `avinya_final_qa`) and were left untouched. No live application code in this change writes to those tables during QA.

## 5. Evidence

- Screenshots (`docs/qa/catalogue-61-softdelete-navigation/`):
  - `00-nav-before-1440.png`, `00-nav-before-loggedin-1440.png` (before fix)
  - `01-admin-new-appointment-prefilled.png` (admin Book now → prefilled test)
  - `02-admin-created-appointment.png` (appointment created by Lab Admin)
  - `03-navbar-fixed-desktop.png` (fixed navbar, logged in)
  - `04-mobile-navbar-menu.png` (mobile menu, 390px)

## 6. Notes

- CB234 Vitamin B12 stays **inactive/incomplete** until a real Net & Standard Amount is entered in Admin → Lab Tests (then set Active). It is already included in the 61 tests and has home collection enabled.
- The 10 demo tests remain in the database as soft-deleted rows (`deleted_at` set) — recoverable, and their historical booking snapshots are preserved.
- Package items removed from a package are now soft-deleted rows; re-adding the same test restores the existing row.
