# PRICING AUDIT — Avinya Diagnostics

**Date:** 25 December 2026 · **Database:** `avinya_diagnostics` (read-only) · **Mode:** audit only — **no prices changed**
**Full row-by-row audit (70 tests):** `docs/qa/audit-2026-12-25/pricing_audit.csv`

## 1. Pricing capability check (per brief §5)

| Required field / rule | Present? | Where |
|---|---|---|
| Net Amount | ✅ `tests.net_amount DECIMAL(10,2) NULL` | DB + admin calculator + PricingService |
| Standard Amount | ✅ `tests.standard_amount` | same |
| Markup Percentage (default 50%) | ✅ `tests.markup_percent` default 50.00 | same |
| Selling Amount | ✅ `tests.price` (kept as Selling Amount for compatibility) | same + `selling_amount` alias in API |
| Discount Amount / Discount % | ✅ `tests.discount_amount`, `tests.discount_percent` | computed & stored by PricingService |
| Profit Amount / Profit Margin | ✅ `tests.profit_amount`, `tests.profit_margin_percent` | computed & stored by PricingService |
| Pricing Status | ✅ `tests.pricing_status ENUM('valid','below_minimum_margin','incomplete')` | DB |
| Booked-item snapshots | ✅ `appointment_tests.price`, `standard_amount`, `discount_percent` | DB |
| Default markup 50% | ✅ all 70 tests `markup_percent = 50.00` | DB |
| Minimum 20% gross margin enforced | ✅ `PricingService::assertSavable()` blocks save/publish; bulk skips failing rows | code + tests |
| No negative discounts | ✅ `GREATEST(0, standard − selling)`; zero rows negative | DB + PricingService |
| Internal cost/profit private | ✅ public responses exclude net/markup/profit/margin; admin responses strip them without `pricing.view` | verified live (`SECURITY_AUDIT.md`) |

**Formulas implemented (verified line-by-line in `backend/services/PricingService.php`):**
`Selling = Net × (1 + Markup%/100)` · `Profit = Selling − Net` · `Margin = Profit / Selling × 100` · `Discount = max(0, Standard − Selling)` · `Discount% = Discount / Standard × 100`.
Enforcement points: `PricingService::compute()` (L53), `assertSavable()` (L127), `storageColumns()` (L187); `TestService::adminTestCreate/Update`, `adminBulkPricing` (`backend/services/TestService.php`); `AdminTestController::assertCanChangePricing/stripInternalPricing/bulkPricing`. Formula test script: `php backend/scripts/qa_pricing_test.php` → **27 passed, 0 failed** (re-run during this audit).

## 2. Live pricing summary (60 supplied/valid tests)

| Metric | Value |
|---|---|
| Valid tests | 60 |
| Gross margin (all) | **33.33%** (min = avg = max; 50% markup) ✅ ≥ 20% |
| Total Net Amount (cost) | ₹40,578.70 |
| Total Standard Amount (reference) | ₹1,04,170.00 |
| Total Selling Amount | ₹60,868.05 |
| Total Profit Amount | ₹20,289.35 |
| Total Customer Discount vs Standard | ₹43,301.95 |
| Discount range | 20.50% (PR159) → 79.00% (CB139); average 47.00% |
| Selling price range | ₹84.00 (PR148 Total TFT) → ₹4,057.50 (HA012 Hb Electrophoresis) |
| Tests selling above standard | 0 |
| Tests with negative discount | 0 |
| Tests below 20% margin | 0 |
| Stored-vs-formula mismatches | 0 across all checks |

## 3. Current value vs proposed calculated value

The CSV appendix lists every test with: current selling/profit/margin/discount, **proposed** values (`Selling = Net × 1.50`, `Profit = Selling − Net`, `Margin = Profit/Selling×100`, `Discount = Standard − Selling`, `Discount% = Discount/Standard×100`) and match flags. Result:

- **All 60 valid tests: current == proposed (100% match). No change proposed.**
- **10 legacy seed tests (incomplete, no Net/Standard): no proposed selling/profit/margin** — the system correctly refuses to invent a cost. Their current selling prices (₹350–₹1,100, total ₹7,350) are unsourced demo values.

Representative rows (sheet SR / code):

| SR | Code | Test | Net | Standard | Selling | Discount | Disc % | Profit | Margin | Status |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | CB076 | Anti CCP Antibody | 543.90 | 1,470.00 | 815.85 | 654.15 | 44.50% | 271.95 | 33.33% | valid |
| 5 | PR159 | Anti Phospholipid Syndrome (APS) Profile | 2,491.00 | 4,700.00 | 3,736.50 | 963.50 | 20.50% | 1,245.50 | 33.33% | valid |
| 29 | HA012 | Hemoglobin Electrophoresis / HPLC, Blood | 2,705.00 | 5,410.00 | 4,057.50 | 1,352.50 | 25.00% | 1,352.50 | 33.33% | valid |
| 33 | CB139 | IgE (Immunoglobulin E) | 248.00 | 1,240.00 | 372.00 | 868.00 | 70.00% | 124.00 | 33.33% | valid |
| 54 | PR148 | Total TFT (T3, T4, TSH) | 56.00 | 400.00 | 84.00 | 316.00 | 79.00% | 28.00 | 33.33% | valid |
| 61 | VDC1660 | Histopathology Biopsy: Extra Large/Cancer Resection Specimen | 1,500.00 | 3,500.00 | 2,250.00 | 1,250.00 | 35.71% | 750.00 | 33.33% | valid |
| — | HEM-001 | Complete Blood Count (CBC) *(legacy seed)* | NULL | NULL | 450.00 | NULL | NULL | NULL | NULL | incomplete |
| — | BIO-002 | Lipid Profile *(legacy seed)* | NULL | NULL | 800.00 | NULL | NULL | NULL | NULL | incomplete |

Illustrative verification requested by the business rules (formulas only, no DB row): Net ₹100 / Standard ₹250 / Markup 50% → Selling ₹150, Discount ₹100 (40%), Profit ₹50, Margin 33.33%, status VALID; Markup 20% → Selling ₹120, Margin 16.67% → blocked; Markup 25% → Margin 20.00% → boundary accepted. All confirmed by `qa_pricing_test.php`.

## 4. Missing values in pricing

| Issue | Count | Tests |
|---|---|---|
| Missing Net Amount | 10 | HEM-001, BIO-001, BIO-002, END-001, BIO-003, BIO-004, END-002, END-003, URN-001, SER-001 (legacy seed/demo rows) |
| Missing Standard Amount | 10 | same rows |
| Supplied test missing from DB (because sheet has no price) | 1 | CB234 Vitamin B12 — needs real Net & Standard before it can be priced |
| Missing description / preparation instructions | 60 imported | not supplied on the sheet |

## 5. Validation & UI behaviour (confirmed in previous QA + code)

- Client calculator mirrors the server (`src/lib/pricing.js`): markup change → selling recalculated; selling edit → markup derived; margin < 20% shows red status and blocks saving (also blocked 422 by API).
- Bulk markup update recalculates & validates per test; rows without Net Amount or below margin are skipped and reported.
- Margin validation applies when saving any priced test, including inactive ones, and when publishing (`status=active`) a test without a cost.
- No price was changed during this audit (DB snapshot before/after identical).
