# LIVE DATA AUDIT — Supplied Test List vs Live Database

**Date:** 25 December 2026 · **Database:** `avinya_diagnostics` (local MySQL 8.0.46) · **Mode:** read-only
**Source of truth:** the supplied **Suburban Diagnostics price list** (printed 01 May 2023, 61 rows; photos `database/data/source/suburban_price_list_page1.jpeg`, `suburban_price_list_page2.jpeg`; transcription `database/data/suburban_price_list_2023.csv`, migration `2026_12_25_007_price_list_import.sql`).
**Full row-by-row reconciliation CSV:** `docs/qa/audit-2026-12-25/live_data_reconciliation.csv`

> This audit treats the supplied diagnostic test list as **live business data**. Nothing was imported, overwritten, edited or deleted during this audit.

## 1. Headline reconciliation

| Metric | Count |
|---|---|
| Tests printed on the supplied sheet | **61** (rows 1–61) |
| Supplied rows with usable price data (Net + Standard) | **60** |
| Supplied rows with **blank price cells** | **1** — SR 56 `CB234 Vitamin B12` (no Commercial Group, Discount %, Standard Price, Discount Amount or Net Amount printed) |
| Tests in live database `tests` table | **70** (all active; 0 soft-deleted) |
| Supplied rows matched in database by test code | **60 / 60** ✅ |
| Supplied rows missing from database | **1** — `CB234` (the blank row above; intentionally not invented) |
| Database tests **not** in the supplied list | **10** — original seed/demo catalogue (`HEM-001 … SER-001`) ⚠️ |
| Duplicate test **codes** | **0** |
| Duplicate test **names** | **3 pairs** (all legacy demo ↔ imported, see §4) |
| Tests with missing **Net Amount** | **10** (the legacy seed tests) |
| Tests with missing **Standard Amount** | **10** (the same legacy seed tests) |
| Supplied rows with value mismatches (name/net/standard/selling/status) | **0** ✅ |
| Tests with inconsistent pricing (arithmetic / margin / negative discount) | **0** ✅ |

## 2. Verified value equality (all 60 imported rows)

For every supplied row matched by `test_code` the live DB row passed all checks:

- `tests.net_amount` == sheet **Net Amount**
- `tests.standard_amount` == sheet **Standard Price**
- `tests.price` (Selling Amount) == `ROUND(net_amount × 1.50, 2)` (default 50% markup; all 60 at 33.33% gross margin)
- `tests.pricing_status` == `valid`
- profit / margin / discount / discount % equal the formula outputs exactly

Example (SR 1 `CB076`): Net ₹543.90, Standard ₹1,470.00 → Selling ₹815.85, Discount ₹654.15 (44.50%), Profit ₹271.95, Margin 33.33% — database matches.

**Arithmetic checks across all 70 rows (SQL):** selling mismatch 0 · profit mismatch 0 · margin mismatch 0 · discount amount mismatch 0 · discount percent mismatch 0 · below-20% margin 0 · status-vs-margin mismatch 0 · negative discount 0 · selling-above-standard 0 · selling-below-net 0.

## 3. Tests with missing Net Amount / Standard Amount (10)

These are the original **seed/demo** rows from `database/seeders.sql` (fictional demo catalogue created for the earlier build). They are **not** in the supplied list and have no cost data:

| id | code | name | price (Selling) | net | standard | pricing_status | status |
|---|---|---|---|---|---|---|---|
| 1 | HEM-001 | Complete Blood Count (CBC) | ₹450.00 | NULL | NULL | incomplete | active |
| 2 | BIO-001 | HbA1c (Glycated Haemoglobin) | ₹650.00 | NULL | NULL | incomplete | active |
| 3 | BIO-002 | Lipid Profile | ₹800.00 | NULL | NULL | incomplete | active |
| 4 | END-001 | Thyroid Profile (TFT) | ₹700.00 | NULL | NULL | incomplete | active |
| 5 | BIO-003 | Liver Function Test (LFT) | ₹750.00 | NULL | NULL | incomplete | active |
| 6 | BIO-004 | Kidney Function Test (KFT) | ₹700.00 | NULL | NULL | incomplete | active |
| 7 | END-002 | Vitamin D (25-OH) | ₹1,100.00 | NULL | NULL | incomplete | active |
| 8 | END-003 | Vitamin B12 | ₹900.00 | NULL | NULL | incomplete | active |
| 9 | URN-001 | Urine Routine & Microscopy | ₹350.00 | NULL | NULL | incomplete | active |
| 10 | SER-001 | Dengue NS1 Antigen & IgM | ₹950.00 | NULL | NULL | incomplete | active |

- Combined selling price of these 10 rows: ₹7,350.00 — **not backed by a cost**, so no margin can be validated; they currently appear in the customer catalogue alongside the real catalogue.
- They also keep three catalogue names duplicated with real tests: **Lipid Profile** (`BIO-002` ↔ `PR130`), **Liver Function Test (LFT)** (`BIO-003` ↔ `PR131`), **Kidney Function Test (KFT)** (`BIO-004` ↔ `PR038`).
- 5 seed packages (`Basic Health Checkup`, `Full Body Checkup`, `Diabetes Care Package`, `Cardiac Risk Screening`, `Women's Wellness Package`, prices ₹1,299–₹3,499) are built only from tests 1–10 — i.e. the package catalogue is also demo data.
- **No action taken** — deactivation/removal is an approval item (`IMPLEMENTATION_PLAN.md` §3).

## 4. Supplied row not in the database

| SR | Code | Name on sheet | Reason |
|---|---|---|---|
| 56 | `CB234` | Vitamin B12 | All price cells are **blank** on the printed page. The importer does not manufacture prices, so the row was excluded and documented in the CSV/migration header. Needs the real Net Amount & Standard Price (or written confirmation to omit it). |

## 5. Values derived (not printed on the sheet) — business confirmation requested

The supplied sheet only carries: SR, Test Code, Test Name, Commercial Group, sheet Discount %, Standard Price, Discount Amount, Net Amount. The following fields in the DB were derived during import and are **not** sheet facts:

| Field | What was assigned | Count |
|---|---|---|
| `category_id` | 8 categories: Hematology 4, Biochemistry 17, Endocrinology 16, Serology & Immunology 16, Microbiology & Culture 5, Molecular Diagnostics 5, Histopathology & Cytology 6, Urine Analysis 1 (note: the only Urine Analysis test is legacy `URN-001`; imported urine culture `MI154` is in Microbiology & Culture) | 60 |
| `sample_type` | e.g. `Blood (serum)` 36, `Whole blood (EDTA)` 4, `Tissue biopsy` 4, `Sputum` 3, `Blood (plasma)` 3, `Whole blood (culture bottle)` 2, `Cervical smear (LBC)` 2, `Blood (citrate plasma)` 2, others | 60 |
| `report_turnaround_hours` | 24h 20, 48h 23, 72h 7, 96h 6, 120h 3, 240h 1 | 60 |
| `home_collection_available = 0` | `PR161`, `CY005` (cytology) and `VDC1658`, `VDC1544`, `VDC1659`, `VDC1660` (histopathology biopsies) — all others `1` | 6 |
| `description`, `preparation_instructions` | both empty (NULL) for all imported tests | 60 |
| Test-name clean-ups | `CB076` printed "…Antibody, I" → "Anti CCP (Cyclic Citrullinated Peptide) Antibody"; `MB009` printed "…PCR, Qu" → "…PCR, Quantitative"; `CB106` printed "…Free & Total, Ser" → "…Serum"; `VDC1660` printed "…Cancer Resection Spe" → "…Specimen" | 4 |
| `commercial_group`, sheet Discount % / Discount Amount | kept in CSV only as provenance; not stored in DB (not needed for the business formulas) | 60 |

## 6. Duplicate / consistency checks

- Duplicate test codes: **none** (60 imported codes + 10 legacy codes are all unique).
- Duplicate test names: **3 pairs**, all legacy demo ↔ imported (`BIO-002`/`PR130` Lipid Profile; `BIO-003`/`PR131` Liver Function Test (LFT); `BIO-004`/`PR038` Kidney Function Test (KFT)).
- Categories: 8 active categories, no empty category; `tests.status` = active for all 70; `tests.markup_percent` = 50.00 for all 70.
- No supplied row has Standard < Net, and no active row has Selling > Standard.

## 7. Conclusion

- The supplied real test list is faithfully present: **60 of 60 priced rows**, exact Net/Standard mapping, 50% default markup, all margin-valid.
- The catalogue currently also shows **10 legacy demo tests** (and 5 demo packages built on them) that are **not** part of the supplied real list. These are the only catalogue items that are not sourced from the supplied list, plus the individually listed derived fields in §5.
- No data was changed. Approval required items are listed in `IMPLEMENTATION_PLAN.md`.
