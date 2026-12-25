# TEST IMPORT IMPLEMENTATION — Bulk Diagnostic Test Import

**Date:** 26 December 2026
**Feature:** Bulk import of diagnostic tests from CSV / Excel (.xlsx) in the existing admin panel (`Test Management`).
**Verified against:** the existing Core PHP 8 + PDO API and React + Vite admin (the repo is not Laravel — see `PROJECT_AUDIT.md`). Everything reuses the existing `tests` / `test_categories` tables, `PricingService`, `TestService` and the existing auth/permission system.

---

## 1. Entry point & UI

- **Test Management:** `AdminTestsPage` now shows an **“Import Tests”** button in the page header (visible with `tests.manage`) and an **“Import Tests”** tab in the catalogue tabs — both open `/admin/tests/import`.
- **New page:** `src/pages/admin/AdminTestImportPage.jsx` (`/admin/tests/import`, route guarded by `RequireAuth permission="tests.manage"`; API additionally requires `pricing.manage`).
- **Workflow on the page:**
  1. **Download template** — CSV template and Excel (.xlsx) template buttons.
  2. **Upload file** — CSV or XLSX only; pick file (max 5 MB, max 5000 rows).
  3. **Duplicate handling** radio: **Skip Duplicates** (default) · **Update Existing Tests** (chooses exactly which fields may be overwritten; pricing fields require an explicit confirmation tick) · **Import as New** (requires an explicit confirmation tick). Per-row override for each duplicate row in the preview table: Skip / Update existing / Import as new.
  4. **Preview & validation** — server validates every row and returns:
     - Summary cards: **Total Uploaded, Valid New Tests, Existing Duplicates, Invalid Records, Missing Net Amount, Missing Standard Amount, Below Minimum Margin, Ready to Import**.
     - Colour legend/status pills: **Green = Valid**, **Yellow = Requires review (draft)**, **Red = Invalid**, **Grey = Duplicate/skipped**.
     - **Column mapping** panel (auto-suggested from headers; change any field → automatic re-validation).
     - Row table (paginated 25/page) with row number, status, test/code/sample type, category, Net / Standard / calculated Selling / Margin, final status, duplicate action selector, and all errors/warnings/duplicate match details.
     - **Download validation report (CSV)** (client-side, all rows).
  5. **Confirm import** — explicit button (`Confirm import (N records)`), disabled while options are invalid or nothing is ready. Staged progress text (uploading → validating → pricing → saving → history). Result panel shows Import #, status, counts (imported / updated / skipped / failed / categories created / example rows ignored), rows needing attention, **Download error report (CSV)**, link to Lab Tests, “Start another import”.
  6. **Import history** — table: Import ID, File name (+ type & strategy), Uploaded by, Upload date, Total rows, Imported, Updated, Skipped, Failed, Import status, Report download (for imports that produced a report). Paginated.

## 2. Import file format

Supported columns (headers are matched case/spacing-insensitively with aliases; manually remappable in the UI):

| Column (template header) | Maps to DB field | Notes |
|---|---|---|
| Test Name | `tests.name` | Required, max 150 chars. Rows whose Test Name starts with `[EXAMPLE]` are ignored automatically. |
| Test Code | `tests.code` | Optional, `A-Z 0-9 _ -`, max 40. Generated (`IMP-<name>`) when blank. |
| Category | `test_categories` (name → id) | Existing or new category (created at import). Blank → `Uncategorized`. |
| Description | `tests.description` | max 5000 |
| Net Amount | `tests.net_amount` | Vendor/lab cost. Missing → incomplete draft. |
| Standard Amount | `tests.standard_amount` | Reference price. Missing → inactive draft, no discount. |
| Markup % | `tests.markup_percent` | Default 50. |
| Selling Amount | `tests.price` (selling) | **Recalculated** — uploaded value is only compared and ignored when it differs. |
| Discount Amount | `tests.discount_amount` | **Recalculated** — never negative. |
| Discount % | `tests.discount_percent` | **Recalculated**. |
| Sample Type | `tests.sample_type` | Blank → `To be confirmed`. |
| Sample Requirements | `tests.sample_requirements` | **New nullable column** (migration 008); shown on admin form + public test detail when present. |
| Preparation Instructions | `tests.preparation_instructions` | max 5000 |
| Report Time | `tests.report_turnaround_hours` | `24`, `48 hours`, `2 days`… (1–720h); blank → 24. |
| Home Collection Available | `tests.home_collection_available` | Yes/No (1/0, TRUE/FALSE); blank → Yes. |
| Status | `tests.status` | Active/Inactive; active requires valid pricing. |

- First non-empty row is the header row. CSV supports UTF-8 BOM, quoted fields and `,` or `;` delimiters.
- **Templates:** CSV = header row + one `[EXAMPLE] …` row; XLSX = sheet **Tests** (headers + `[EXAMPLE]` row) + sheet **Instructions** (required/optional field descriptions, pricing guidance, duplicate rules, limits). Example rows are never imported.
- Limits: 5 MB file, 5000 rows per import (config `MAX_IMPORT_UPLOAD_BYTES` / `MAX_IMPORT_ROWS`; PHP `upload_max_filesize` / `post_max_size` must be at least as large on the host).

## 3. Validation rules

- **Errors (row invalid, not imported):** empty Test Name; name > 150 chars; invalid Test Code characters; non-numeric / negative / >1,000,000 Net or Standard Amount; markup outside 0–1000; **gross margin < 20%**; invalid Report Time; invalid Home Collection / Status values; text fields over their limits.
- **Requires review (imported as INACTIVE draft, counted separately):**
  - **Net Amount missing** → `pricing_status = incomplete`, selling 0, no discount, `status = inactive` (never published).
  - **Standard Amount missing** → `status = inactive`, selling calculated from Net + Markup, no discount fields. Never invented.
- **Valid:** Net + Standard present, margin ≥ 20%, status honoured (Active/Inactive).
- **Uploaded Selling / Discount values are never trusted:** backend always recalculates via `PricingService::compute()`; mismatches are reported as warnings (`Uploaded … does not match the calculated …`). Currency-formatted amounts like `₹1,470.00` are parsed.
- **Notes:** generated code, new category creation, defaulted sample type / category, uploaded-value mismatches.

## 4. Pricing calculations (reused `PricingService`)

`Selling = Net × (1 + Markup% ÷ 100)` (default 50% → 33.33% gross margin) · `Profit = Selling − Net` · `Margin = Profit ÷ Selling × 100` (minimum 20%) · `Discount = max(0, Standard − Selling)` · `Discount% = Discount ÷ Standard × 100`.
All stored values are written through `PricingService::storageColumns()` and re-validated by `TestService::adminTestCreate/adminTestUpdate` (`PricingService::assertSavable()`), so imported rows follow the same rules as manual edits. One small hardening: `PricingService::compute()` now only computes discount when there is a positive selling price (so incomplete/missing-net rows don't get a misleading 100% discount).

## 5. Duplicate detection

- Existing tests are matched by **Test Code (uppercase, exact)** first, then by **normalised Test Name** (lowercase, Unicode letters/digits, whitespace-collapsed) — then duplicates **within the uploaded file** (same code or same normalised name as an earlier row).
- Duplicate rows show the matched existing test (code + name) and the match reason.
- **Skip Duplicates:** existing record untouched; row counted as skipped.
- **Update Existing Tests:** only the administrator-selected fields are updated; an empty cell never clears an existing value; Test Name / Test Code are never changed by updates; selecting pricing fields requires the explicit confirmation tick (server rejects without it); updated rows run through `TestService::adminTestUpdate()` so margin / publish validation still applies; a row failing validation is recorded as failed and the existing test is left unchanged.
- **Import as New:** requires confirmation (global tick for the strategy, or explicit per-row action); a colliding code is suffixed (`CB076-2`) and reported; new tests get normal unique codes.
- In-file duplicates: first row imports; later rows are duplicates (skip by default; “import as new” gets a suffixed code; “update” is not possible for an in-file duplicate → skipped with a note).

## 6. Safe processing & API

New endpoints (`backend/controllers/AdminTestImportController.php`, registered before `/admin/tests/{id}`):

| Method & route | Permission | Purpose |
|---|---|---|
| `GET /api/admin/tests/import/template?format=csv\|xlsx` | `tests.manage` | Download template |
| `POST /api/admin/tests/import/preview` (multipart: `file`, optional `mapping`, `strategy`, `update_fields`, `confirm_pricing_update`, `confirm_new_duplicates`, `row_actions`) | `tests.manage` + `pricing.manage` | **Read-only** validate + preview (no DB writes) |
| `POST /api/admin/tests/import` (same fields) | `tests.manage` + `pricing.manage`, rate limit 30/10 min per admin | Confirm import |
| `GET /api/admin/tests/import/history?page=&per_page=` | `tests.manage` | Import history |
| `GET /api/admin/tests/import/{id}/errors` | `tests.manage` | Download stored error/outcome report (CSV) |

Safeguards: extension whitelist (csv/xlsx) + size + rows limits, uploaded-file checks, MIME/zip validation, ZIP entry unzip-size cap (20 MB) for XLSX, CSV binary-content rejection, strict per-row validation, PDO prepared statements, per-row database transactions (`TestService` create/update), zip-bomb guard, `gc_collect_cycles()` every 100 rows, import history row created before processing and finalised with counts/status/errors, `audit_logs` entry `tests.imported` (or `tests.import_failed`) with filename, strategy, counts and categories created. On a fatal failure the history row is marked `failed` and existing tests are not changed. Category creation is slug-safe (reuses/revives an existing slug) and cached per import.

## 7. Database changes (migration `2026_12_25_008_test_import.sql`)

Additive only — **no existing data changed or deleted**:

- `ALTER TABLE tests ADD COLUMN sample_requirements TEXT NULL AFTER sample_type;`
- New table `test_imports`: `id, filename, file_type ENUM('csv','xlsx'), uploaded_by_user_id FK users, duplicate_strategy ENUM('skip','update','new'), total_rows, imported_count, updated_count, skipped_count, failed_count, status ENUM('processing','completed','partial','failed'), summary JSON, errors JSON, created_at, completed_at` + indexes.
- Recorded in `schema_migrations`. `database/schema.sql` and `database/seeders.sql` updated for fresh installs (verified in a scratch DB: 36 tables, 70 tests, `test_imports` present, migration 008 recorded).

**Applied to the local database:** backup `backups/avinya_diagnostics_20261226-000756_pre_test_import.sql.gz` (sha256 `2bf19bbf…35de`), then migration 008. Before/after unchanged: tests 70, appointments 41, appointment_tests 50, categories 8, test_imports 0. No test was imported into the live catalogue during development/QA.

## 8. Modified / new files

**New**
- `database/migrations/2026_12_25_008_test_import.sql`
- `backend/helpers/XlsxReader.php` (zip + DOM, no dependencies), `backend/helpers/XlsxWriter.php`
- `backend/services/TestImportService.php`
- `backend/controllers/AdminTestImportController.php`
- `backend/scripts/qa_import_test.php` (41 automated checks)
- `src/pages/admin/AdminTestImportPage.jsx`
- Docs: `TEST_IMPORT_IMPLEMENTATION.md`, `TEST_IMPORT_QA_REPORT.md`; screenshots `docs/qa/test-import/`

**Modified**
- `backend/routes/api.php` (5 import routes), `backend/config/config.php` (`max_import_bytes`, `max_import_rows`), `.env.example` (optional `MAX_IMPORT_*`)
- `backend/services/PricingService.php` (discount only when selling > 0), `backend/services/TestService.php` (`sample_requirements` in public/test selects, create, update), `backend/controllers/AdminTestController.php` (validation rule)
- `database/schema.sql`, `database/seeders.sql`
- `src/App.jsx` (route), `src/layouts/AdminLayout.jsx` (page title), `src/pages/admin/AdminTestsPage.jsx` (Import Tests button + tab, Sample requirements field), `src/pages/public/TestDetailPage.jsx` (shows sample requirements), `src/styles/extra.css` (import page styles)

## 9. Hostinger / deployment notes

- No new dependencies (no Composer packages; PHP `zip` + `dom` extensions are used for XLSX — both standard on Hostinger; if `zip` is missing the API returns a clear message asking for CSV).
- Existing deploy scripts already ship `database/migrations/` and apply pending migrations via `schema_migrations`, so `2026_12_25_008_test_import.sql` is applied automatically on the next deploy. Release build verified (`bash deploy/build-hostinger.sh`, 2.9 MB) including the new service/controller/helpers/migration.
- Set PHP `upload_max_filesize` and `post_max_size` to at least the desired import size (default app limit 5 MB / 5000 rows) in Hostinger hPanel. Local PHP CLI currently caps uploads at 2 MB (`upload_max_filesize`), which the API handles with a clear “file too large” message.
