---
name: "independent-review-loop"
description: "Run the 11-step independent review and correction loop"
---

# Independent Review and Correction Loop

1. Specialist research → 2. Department recommendation → 3. Parent approval of approach → 4. Implementation →
5. Independent code/design review → 6. Functional testing → 7. Browser verification → 8. Defect correction →
9. Regression testing → 10. Parent verification → 11. Final acceptance.

Severity: **CRITICAL** (blocks essential operation or serious exposure), **HIGH** (breaks important feature/journey),
**MEDIUM** (material quality/usability impact), **LOW** (minor presentation/maintainability), **IMPROVEMENT** (optional).

On defect: record issue, assign severity, return to responsible agent, request targeted correction, independently verify,
repeat affected regression tests. Do not mark critical functionality complete while CRITICAL defects remain.

