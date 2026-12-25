# CATALOGUE UPDATE — QA Report

**Date:** 26 December 2026
**Environment:** macOS · PHP 8.6.1 · MySQL 8.0.46 · Vite 5.4.21 · `agent-browser` 0.27.0
**Test setup:** all mutating UI/API checks ran on a clone of the migrated database (`avinya_catalogue_qa`, QA API `:8001`, QA Vite `:5174`). The live database received only the two migrations (009 additive columns, 010 demo catalogue cleanup) after a verified backup. QA clone dropped and QA servers stopped afterwards.

## 1. Summary

| Area | Result |
|---|---|
| PHP lint (all backend files) | ✅ 0 errors |
| Existing unit checks (`qa_pricing_test`, `qa_import_test`) | ✅ 27/27, 41/41 |
| Production build + Hostinger release build | ✅ pass (release includes migrations 009/010 + updated backend files) |
| Fresh-install parity (schema + seeders + 007 + 010) | ✅ 60 active tests, 0 demo codes, 0 active packages, 7 active categories, 3 detail columns, 10 migrations |
| Live catalogue after migration | ✅ 60 active tests (all with standard price), 0 active packages, 7 active categories |
| Bookings/data untouched | ✅ appointments 41, appointment_tests 50; checksums of appointments, appointment_tests, sample_collections, reports, report_files, invoices, payments, patients, crm_leads identical before/after migration |
| Browser QA desktop + mobile 390 | ✅ pass, 0 console errors |

## 2. Checks performed

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | **Strike-through on standard price + selling price shown** (public listings & detail) | ✅ | `/tests` (1440px): 9 cards, each with `.price` (selling) and `.price-standard` with computed `text-decoration: line-through`, plus discount badge. Example: Anti CCP — selling **₹815.85**, standard ~~₹1,470.00~~, **44.5% off**. `allCardsStrike: true`. Screenshot `01-tests-listing-prices.png`. |
| 2 | **Test detail page pricing** | ✅ | `/tests/11`: booking summary shows ₹815.85, struck ₹1,470.00, 44.5% off. No internal Net / profit / margin text on public page (`internalLeak: false`). Screenshot `03-test-detail-with-details.png`. |
| 3 | **Home Collection page pricing** | ✅ | `/home-collection`: 6 cards now use `PriceBlock`; first card selling ₹815.85, struck ₹1,470.00, 44.5% off. |
| 4 | **Home page popular tests after demo removal** | ✅ | Before fallback: section rendered skeleton placeholders (no `is_popular` tests left). After `PublicController::home` fallback: 6 real tests shown, all with struck standard price, 0 skeletons; packages empty-state message shown. Screenshot `05-home-popular-tests.png`; live API `/public/home` returns 6 popular tests (first CB076). |
| 5 | **Admin listing shows standard price + selling price** | ✅ | `/admin/tests`: headers include **Standard price** and **Selling price**; first row ₹3,500.00 / ₹2,250.00; CB076 row ₹1,470.00 / ₹815.85. Screenshot `02-admin-tests-listing-prices.png`. |
| 6 | **Admin can add/edit What / Why / How details** | ✅ | Edit modal for CB076 shows textareas “What this test does”, “Why this test is done”, “How this test is done”; saved via UI → toast “Test updated.”, modal closed; DB columns updated with text; reopening edit modal shows persisted values; pricing (₹815.85 / ₹1,470.00) unchanged by the edit. |
| 7 | **Public test detail shows the details sections** | ✅ | `/tests/11` after admin edit: **Test details** panel with “WHAT THIS TEST DOES”, “WHY THIS TEST IS DONE”, “HOW THIS TEST IS DONE” and the saved copy; tested on the QA clone only (live tests keep empty detail fields — no invented medical content). |
| 8 | **Empty details handled gracefully** | ✅ | Before any details were entered, `/tests/11` showed only “About this test” + “Preparation instructions” (no empty Test details panel). Public API returns `what_it_does/why_it_is_done/how_it_is_done: null`. |
| 9 | **Demo lab tests removed, only supplied tests remain** | ✅ | Live API `/public/tests?per_page=100`: total **60**, 0 demo codes (`HEM-001`, `BIO-001…004`, `END-001…003`, `URN-001`, `SER-001`), all 60 have `standard_amount` and `discount_available: true`. Live DB active tests = 60. Admin tests total = 60. Demo tests are soft-deleted (recoverable) with history preserved. |
| 10 | **Demo packages / empty category hidden** | ✅ | Public `/public/packages` → 0 items; `/packages` page shows its clean empty state (“No packages available yet…”). Public `/public/categories` → 7 categories (Urine Analysis hidden; inactive in admin). Admin packages list shows the 5 seeded packages as `inactive`. |
| 11 | **Existing bookings & records untouched** | ✅ | Migration before/after checksums identical for appointments, appointment_tests, sample_collections, reports, report_files, invoices, payments, patients, crm_leads. Admin `/admin/appointments` still lists 15 rows per page with no errors. |
| 12 | **Responsive behaviour (mobile 390×844)** | ✅ | `/tests`: `scrollWidth == innerWidth == 390` (no overflow), first card selling ₹815.85 / struck ₹1,470.00; `/tests/11`: no overflow, all three detail sections render. Screenshot `04-test-detail-mobile.png`. |
| 13 | **Console / runtime errors** | ✅ | 0 console error entries across `/tests`, `/tests/11`, `/home-collection`, `/`, `/packages`, `/admin/tests` flows. |
| 14 | **Fresh install path** | ✅ | schema.sql + seeders.sql + 007 + 010 → 60 active tests (all with standard), 0 demo left, 0 active packages, 7 active categories, detail columns present, 10 migrations recorded. |
| 15 | **Backup safety** | ✅ | Pre-change backup `backups/avinya_diagnostics_20261226-003107_pre_catalogue_update.sql.gz`, gzip-tested, sha256 `0a23663059142202ff0645977f93244fbd427c6e00e84df4214296a328ffa67d`. |

## 3. Known limitations / notes

- The 60 real tests have **empty** What/Why/How details until the admin fills them in the edit modal (no medical copy invented).
- Demo packages remain in the database as **inactive** rows (reversible); they can be deleted from the admin Test Packages page if no longer wanted.
- The demo-only `Urine Analysis` category is inactive (empty); re-enable it if tests are added to it later.
- Need to run pending migrations (`009`, `010`) on Hostinger via the deploy runner / phpMyAdmin as usual.
- No automated React test suite exists in this repo (same as previous sessions); verification used build checks, API tests and browser automation.

## 4. Evidence

- Screenshots (`docs/qa/catalogue-update/`):
  - `01-tests-listing-prices.png`
  - `02-admin-tests-listing-prices.png`
  - `03-test-detail-with-details.png`
  - `04-test-detail-mobile.png`
  - `05-home-popular-tests.png`
