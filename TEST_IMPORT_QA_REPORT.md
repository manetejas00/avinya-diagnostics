# TEST IMPORT QA REPORT — Bulk Diagnostic Test Import

**Date:** 26 December 2026
**Environment:** macOS · PHP 8.6.1 (dev server) · MySQL 8.0.46 · Vite 5.4.21 · `agent-browser` 0.27.0
**Live catalogue safety:** all import tests ran against a **cloned scratch database** (`avinya_import_qa`, second API on `:8001`, second Vite on `:5174` → `:8001`). The real database (`avinya_diagnostics`) only received the additive migration 008 — tests stayed at 70, `test_imports` 0, categories 8.
**Tools:** `php backend/scripts/qa_import_test.php` (41 checks), `qa_pricing_test.php` (27 checks), curl against the QA API, `agent-browser` on the QA UI, live-vs-clone DB checksum comparison.

## 1. Summary

| Area | Result |
|---|---|
| Automated unit checks (spreadsheet helpers, mapping, validation, pricing, duplicates, actions) | ✅ 41 / 41 pass |
| Pricing formula checks (existing) | ✅ 27 / 27 pass |
| PHP lint (all backend files) | ✅ 0 errors |
| Production build / Hostinger release build | ✅ pass (release 2.9 MB includes migration 008 + import files) |
| Fresh-install parity (schema.sql + seeders.sql + 007 in scratch DB) | ✅ 36 tables, 70 tests, `test_imports` + `sample_requirements` present, 8 migrations |
| API import flows (CSV, XLSX, large file, duplicates, update, invalid files) | ✅ all pass |
| Browser UI flows (upload → preview → mapping → confirm → result → history) desktop + mobile 390 | ✅ pass, 0 console errors |
| Existing bookings / data untouched | ✅ appointments, appointment_tests, sample_collections, reports, report_files, invoices, payments, patients, laboratory_settings, packages, slots — checksums **IDENTICAL** between live DB and QA clone after all imports |

## 2. Mapping to the required QA test cases

| # | Required test | Result | Evidence |
|---|---|---|---|
| 1 | Import valid Excel file | ✅ | `valid.xlsx` (3 rows) previewed & imported: 2 active + 1 missing-standard draft inactive. Also uploaded through the UI (`ui_fresh.xlsx`, XLSX preview shows valid row). |
| 2 | Import valid CSV file | ✅ | `valid_simple.csv`: 2 imported; `ui_fresh.csv` imported through the browser UI (Import #10, 2 imported); DB prices 150.00 / 300.75 with 33.33% margin and 40% / 49.88% discount. |
| 3 | Import a large test list | ✅ | `large.csv` 600 rows: preview 0.07 s, import 0.60 s, 600 imported (60 inactive), 0 failed. 5001 rows rejected with 422 “maximum is 5000 rows per import”. |
| 4 | Import duplicate test names | ✅ | `Anti CCP (Cyclic Citrullinated Peptide) Antibody` (existing CB076) → duplicate (name match); `Lipid Profile` → duplicate (name match PR130). Normalised matching handles case/whitespace/punctuation. |
| 5 | Import duplicate test codes | ✅ | `CB076` duplicate → skipped by default; update mode updated PR130 only for approved fields; import-as-new created `CB076-2`; second new got `QA-DUP-NAME-2`. In-file duplicate detected too. |
| 6 | Import missing Net Amount | ✅ | `QA Import Missing Net` → yellow review, `pricing_status=incomplete`, price 0.00, no discount, inactive draft; hidden from public catalogue. |
| 7 | Import missing Standard Amount | ✅ | `QA Import Missing Standard` → yellow review, selling 150.00, no discount, inactive draft; hidden from public catalogue. |
| 8 | Import invalid prices | ✅ | Negative net → invalid “Net Amount cannot be negative.”; non-numeric → invalid “Net Amount must be a valid number.”; invalid rows not inserted. |
| 9 | Import below 20% margin | ✅ | Markup 20% → 16.67% margin → invalid row “Profit margin is 16.67%, below the minimum 20%…”; counted under Below Minimum Margin; not inserted. Markup 25% boundary → 20.00% valid (unit test). |
| 10 | Import special characters in test names | ✅ | `Anti–CCP (β) "QA Special" & <tags> 100%` stored and returned exactly in public API JSON; `QA XLSX Special β & "quotes"` stored from XLSX. |
| 11 | Upload unsupported file types | ✅ | `unsupported.txt` → 422 “Unsupported file type. Upload a CSV (.csv) or Excel (.xlsx) file.” (API + UI alert). |
| 12 | Upload empty files | ✅ | `empty.csv` → 422 “The uploaded file is empty.”; `header_only.csv` → 422 “The uploaded file has a header row but no data rows.” |
| 13 | Upload malformed files | ✅ | `malformed.xlsx` / non-zip → 422 “The XLSX file could not be opened. It may be corrupted or password protected.”; binary CSV → 422 “corrupted (binary content detected)”. |
| 14 | Update existing tests with approval | ✅ | Guards: update without fields → 422; pricing fields without confirmation → 422 (preview & import). With `description` + `net_amount` + `confirm_pricing_update=1`: PR130 description updated, net 300 → selling 450, discount 550 (55%), margin 33.33%, name/status unchanged. Below-margin update attempted → failed row, existing test unchanged. |
| 15 | Verify customer-facing prices after import | ✅ | `/public/tests?search=QA Import Alpha` → price 150, standard 250, discount 100 (40%), no `net_amount`/`markup_percent`/`profit_*`/`pricing_status` keys; public detail exposes `sample_requirements`; a row whose uploaded selling (₹200) differed from the calc (₹150) is sold at ₹150. |
| 16 | Verify existing bookings remain intact | ✅ | After all imports, checksums of `appointments`, `appointment_tests`, `sample_collections`, `reports`, `report_files`, `invoices`, `payments`, `patients`, `laboratory_settings`, `test_packages`, `test_package_items`, `time_slots` are identical between live DB and the imported QA clone (only `users` differs from QA logins). |

## 3. Other verified behaviour

- **Permissions:** unauthenticated preview 401; CRM and lab-technician on preview / import / history / template → 403 (restricted to `tests.manage` + `pricing.manage` for preview/import).
- **Preview is read-only:** preview of the 12-row mixed file left tests at 70 and `test_imports` at 0.
- **Summary counts** (mixed file): Total 12 · Valid New 5 · Requires review 2 · Existing Duplicates 2 · Invalid 3 · Missing Net 1 · Missing Standard 1 · Below Minimum Margin 1 · Ready to Import 7 (duplicates skipped). Import result: 7 imported, 2 skipped, 3 failed, 1 category created (`QA New Category`), generated code `IMP-QA-IMPORT-NO-CODE`.
- **Templates:** CSV template has the 16 headers + `[EXAMPLE]` row; XLSX template = `Tests` + `Instructions` sheets (2 sheets verified via zip + reader). Uploading the template CSV as-is → `total_uploaded: 0, example_rows_ignored: 1` (example never imported).
- **Manual mapping:** `alt_headers.csv` (`test name / Code / Lab Cost / Standard Price / TAT / Status`) mapped by explicit header-name mapping → valid row with net 120, standard 300 → selling 180, discount 40%, TAT 36h.
- **Per-row action:** `duplicates.csv` with `row_actions {"3":"new"}` and strategy skip → row 2 skipped, row 3 created as new with suffixed code `QA-DUP-NAME-2`; correct counts.
- **History:** 10 import records listed with file name/type/strategy, uploaded-by, date, total/imported/updated/skipped/failed counts, status label (Completed / Completed with errors / Failed) and report link; `has_errors` true when a report exists.
- **Error report download:** `GET /admin/tests/import/2/errors` → CSV (`test-import-2-report-mixed.csv`) with Row, Outcome, Test Name, Test Code, Errors, Warnings, Duplicate/Existing record (10 data rows for the mixed import).
- **Audit log:** `tests.imported` entry for each import with filename, file type, strategy and counts.
- **Category handling:** new category created (`QA New Category`, slug `qa-new-category`), existing categories reused; blank category falls back to `Uncategorized`.
- **Browser UI (desktop 1440):** Test Management page shows the Import Tests button + tab; `/admin/tests/import` loads (topbar “Import Tests”); template buttons click without error; CSV upload → summary cards, legend, mapping panel (16 of 16 mapped), colour-coded rows, duplicate action selects, disabled confirm for 0 ready; fresh CSV → “Confirm import (2 records)” enabled → result panel “Import #10 · Completed” with counts; history row #10 appears; strategy switch to Update shows hint until fields picked, pricing confirm checkbox appears when Net Amount is ticked, preview refreshes to `update` action; unsupported `.txt` shows the server error message; XLSX upload renders preview.
- **Browser UI (mobile 390×844):** import page and preview table → `scrollWidth == innerWidth == 390` (no horizontal overflow); summary cards wrap 2-up.
- **Console / errors:** 0 console errors during the browser flow.

## 4. Retained known limitations

- Import progress is shown as staged status text (upload → validate → pricing → save → history) during a single confirm request (server processes rows sequentially with a transaction per row and batches of 100); there is no row-by-row percentage stream.
- Maximum 5 MB and 5000 rows per import (PHP `upload_max_filesize` / `post_max_size` must be raised on the host to match; local CLI PHP currently limits uploads to 2 MB, which returns a clean “file too large” error).
- XLSX support requires PHP `zip` (+ `dom`), standard on Hostinger; when `zip` is missing the API returns a clear message asking for CSV.
- Only the first worksheet of an XLSX file is read; formulas are not evaluated (cached values / inline strings are read).
- Empty cells never clear existing values in update mode; Test Name and Test Code cannot be changed via import updates (by design).
- Not re-tested here: Hostinger production deploy (no credentials) — the migration is included in the release and the deploy runner applies it automatically.

## 5. Evidence files

- Screenshots: `docs/qa/test-import/01-import-page-desktop.png`, `02-preview-mixed-desktop.png`, `03-import-result-desktop.png`, `04-import-page-mobile.png`, `05-preview-mobile.png`
- Automated checks: `backend/scripts/qa_import_test.php` (41 passed, 0 failed), `backend/scripts/qa_pricing_test.php` (27 passed, 0 failed)
- Pre-migration backup: `backups/avinya_diagnostics_20261226-000756_pre_test_import.sql.gz` (sha256 `2bf19bbf8471b7d4dca872bece1e2dde59e0415e0f4ab8439e1457ac675335de`)
- Live DB after QA: tests 70 · test_imports 0 · categories 8 · appointments 41 · appointment_tests 50 · schema_migrations 8
