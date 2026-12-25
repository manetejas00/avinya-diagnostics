# CATALOGUE UPDATE — Standard Price Display, Admin Price Column, Test Details & Demo Test Cleanup

**Date:** 26 December 2026
**Scope:** Customer-facing pricing display, admin test listing + detail fields, and removal of the seeded demo lab tests so only the supplied price-list catalogue remains.

---

## 1. Customer-facing pricing: struck standard price + selling price

- `PriceBlock` (`src/components/common/PriceBlock.jsx`) already shows the **Selling Amount** prominently, the **Standard Amount struck through** when a discount applies, and the **discount % badge**.
- Hardened the strike-through style (`src/styles/extra.css`): `.price-standard` now declares `text-decoration: line-through` explicitly (verified computed style `line-through` in the browser).
- **Home Collection page** (`src/pages/public/HomeCollectionPage.jsx`) previously showed only the selling price with plain text. It now uses `PriceBlock`, so it shows selling price + struck standard price + discount % like the rest of the site.
- All 60 active tests have a standard amount greater than selling price, so every public card/detail shows: **selling price**, struck **standard price**, and **% off** — e.g. CB076: `₹815.85` ~~`₹1,470.00`~~ · `44.5% off`.
- Internal pricing (Net Amount, markup, profit, margin) remains hidden from all public endpoints and pages.

## 2. Admin panel listing: Standard price column

- `src/pages/admin/AdminTestsPage.jsx` table now shows **Standard price** and **Selling price** columns side by side (standard amount right-aligned; `—` when not set). The admin API already returned `standard_amount` via `t.*`.
- **Lab Tests** admin edit modal also now handles the new test detail fields (see §3).

## 3. Test details: What this test does · Why this test is done · How this test is done

- **Migration `2026_12_26_009_test_details.sql`** (additive): adds `what_it_does`, `why_it_is_done`, `how_it_is_done` (`TEXT NULL`) to `tests`.
- **Backend:**
  - `TestService::publicTest()` returns the three fields on the public test detail response (not on list cards).
  - `TestService::adminTestCreate()` / `adminTestUpdate()` persist them.
  - `AdminTestController::validateTestPayload()` validates each as `max:5000`.
- **Admin panel (`AdminTestsPage.jsx`):** edit/create modal now has three textareas — **What this test does**, **Why this test is done**, **How this test is done** (placeholders explain each) — saved with the test. Empty values are saved as empty so admins can clear a field.
- **Customer test detail page (`TestDetailPage.jsx`):** shows a **Test details** panel with the sections *What this test does*, *Why this test is done*, *How this test is done* — each section renders only when filled; the panel is hidden when all three are empty.
- **No medical content was invented:** the 60 real tests start with these fields empty; the laboratory admin fills them from the admin edit modal.

## 4. Demo lab tests removed — only the supplied real tests remain

- **Migration `2026_12_26_010_remove_demo_catalogue.sql`** (data-only, reversible):
  - Soft-deletes the 10 seeded demo tests by code (`HEM-001`, `BIO-001`…`BIO-004`, `END-001`…`END-003`, `URN-001`, `SER-001`) — sets `deleted_at`, `status='inactive'`. Soft delete keeps `appointment_tests`, `crm_leads` and `test_package_items` references valid and preserves historical booking snapshots.
  - Deactivates any active package left with **no** active tests — this is the 5 seeded demo packages (Basic Health Checkup, Full Body Checkup, Diabetes Care Package, Cardiac Risk Screening, Women's Wellness Package).
  - Deactivates any active category left with **no** tests — the demo-only `Urine Analysis` category.
- **Result on the live catalogue:** 60 active tests (all from the supplied price list, all with Standard + Selling + Discount), 7 active categories, 0 active packages (public `/packages` shows its empty state), 0 demo codes visible anywhere.
- **Homepage fallback (`PublicController::home`):** with no tests flagged `is_popular` after demo removal, the home page would have shown skeleton placeholder cards. The endpoint now falls back to the active catalogue when no popular tests exist, so the “Popular lab tests” section shows real tests (the admin can still curate `is_popular` later).
- **Fresh installs:** `schema.sql` includes the new columns; `seeders.sql` records migration 009 as applied; the Hostinger build instructions and deploy runner apply `007` (real price-list) and `010` (demo cleanup) on fresh installs → verified fresh install yields exactly **60 active tests, 0 demo tests, 0 active packages, 7 active categories**.
- Existing appointments (41), appointment_tests (50), sample collections, reports, invoices, payments, patients and CRM leads are **unchanged** (checksums identical before/after).

## 5. Database changes & backup

| Migration | Contents |
|---|---|
| `2026_12_26_009_test_details.sql` | `ALTER TABLE tests ADD what_it_does / why_it_is_done / how_it_is_done TEXT NULL` |
| `2026_12_26_010_remove_demo_catalogue.sql` | Soft-delete 10 demo tests by code; deactivate empty packages & categories |

**Backup before applying:** `backups/avinya_diagnostics_20261226-003107_pre_catalogue_update.sql.gz` (sha256 `0a23663059142202ff0645977f93244fbd427c6e00e84df4214296a328ffa67d`, gzip-tested).

**Live state before → after:** active tests 69 → **60** (10 soft-deleted, including the previously deleted SER-001), active packages 5 → **0**, active categories 8 → **7**, schema_migrations 8 → **10**; appointments/tests/samples/reports/payments unchanged.

## 6. Files changed

**Added**
- `database/migrations/2026_12_26_009_test_details.sql`
- `database/migrations/2026_12_26_010_remove_demo_catalogue.sql`
- Docs: `CATALOGUE_UPDATE_IMPLEMENTATION.md`, `CATALOGUE_UPDATE_QA_REPORT.md`; screenshots `docs/qa/catalogue-update/`

**Modified**
- Backend: `backend/services/TestService.php` (detail fields in publicTest / create / update), `backend/controllers/AdminTestController.php` (validation), `backend/controllers/PublicController.php` (home popular-tests fallback)
- Database/dev: `database/schema.sql`, `database/seeders.sql`, `deploy/build-hostinger.sh` (fresh-install instructions)
- Frontend: `src/pages/admin/AdminTestsPage.jsx` (Standard price column, 3 detail textareas), `src/pages/public/TestDetailPage.jsx` (Test details panel), `src/pages/public/HomeCollectionPage.jsx` (PriceBlock), `src/styles/extra.css` (explicit line-through)

## 7. Notes

- To restore a demo test in future: `UPDATE tests SET deleted_at = NULL, status='active' WHERE code='…'` (and re-enable the package/category if needed). No schema or booking data was destroyed.
- The admin “Popular” checkbox (`is_popular`) is unchanged — mark chosen real tests as popular to curate the homepage independently of the fallback.
- Hostinger: deploy can apply the two new migrations automatically via the existing migration runner; no manual data changes needed.
