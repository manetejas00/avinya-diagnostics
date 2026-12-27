# Internal Draft Test Bundle — Clinician Review Required

**Status:** Draft only; unpublished, unpriced, and not bookable.
**Purpose:** Candidate grouping from the locally available test catalogue, focused on cancer-related catalogue entries plus broader health investigations. This is not a clinically validated screening or diagnostic package and is not a recommendation to order these tests.

## Candidate tests

| Code | Existing catalogue name | Draft grouping |
|---|---|---|
| PR161 | Cervical Cancer Screen Panel | Cancer-related candidate |
| CB071 | CA 125 | Cancer-related candidate |
| CB106 | PSA (Prostate Specific Antigen), Free & Total, Serum | Cancer-related candidate |
| PR038 | Kidney Function Test (KFT) | Broader health candidate |
| PR131 | Liver Function Test (LFT) | Broader health candidate |
| PR130 | Lipid Profile | Broader health candidate |
| CB118 | HbA1c (Hemoglobin A1c), Blood | Broader health candidate |
| PR148 | Total TFT (T3, T4, TSH) | Broader health candidate |
| CB092 | CRP (C-Reactive Protein) | Broader health candidate |
| CB371 | Ferritin | Broader health candidate |
| CB235 | Vitamin D (25-Hydroxyvitamin D2 & D3), Total | Broader health candidate |

These are **draft candidates only**. Inclusion does not establish clinical suitability, screening effectiveness, eligibility, or availability. The package name and description should remain internal and neutral until qualified-clinician review is complete.

## Review required before activation

- Confirm the exact test codes and whether any item should be removed or replaced.
- Confirm intended population, clinical indications, contraindications, and whether separate population-specific packages are needed.
- Review overlap and alternatives. The separately listed PAP smear LBC (CY005) may overlap with the cervical panel; PSA total (CB177) is an alternative catalogue entry to review rather than automatically adding both.
- Histopathology biopsy items (VDC1658, VDC1544, VDC1659, VDC1660) are excluded from this fixed candidate bundle because they are specimen-dependent diagnostic services and need a separate ordering workflow.
- Approve patient-facing wording, preparation instructions, sample collection capability, follow-up/referral workflow, package price, and report turnaround.

## Source and implementation boundary

The local public test API returned 60 catalogue entries during this work. This is local-runtime evidence only; production catalogue contents and operational availability were not verified. The draft is authored by migration `2026_12_27_017_unpriced_package_drafts.sql` with status `draft`, NULL price and turnaround, and is excluded from public package queries. The migration has **not** been applied to any database.

Do not activate or publish the draft until the review items above have been approved. No price, discount, cancer-detection claim, prevention claim, or clinical outcome is asserted here.

If approved later as a package, the pricing rule is: **package price = sum of the included tests’ current catalogue prices × 1.5** (a 50% markup, not a 50% profit margin). The admin screen previews this formula; the API recalculates and validates it against the selected active tests. No price is assigned while this bundle remains a draft.
