---
name: "website-release-gate"
description: "Apply the evidence-based website quality scorecard and final multi-agent acceptance checklist before declaring any website production-ready"
---

# Website Release Gate

Activate before approving a website build, redesign, optimization or deployment package. Operate independently of implementation.

## Blocking conditions (CRITICAL)

Any of the following blocks approval regardless of overall score:
- Broken primary conversion (contact/booking/checkout/donation) or broken essential navigation
- Exposed private information or credentials
- Failed production build
- Accessible-content failure that prevents essential tasks
- Unresolved CRITICAL or HIGH defect
- Unverified claims presented as tested or launched

## Quality scorecard (section 43)

Score only with evidence; distinguish subjective design evaluations from measured technical results.

| Category | Weight | Evidence required |
| --- | --- | --- |
| Visual design | 10% | Screenshot review against approved direction; originality check |
| User experience | 8% | Task walkthrough, friction log |
| Responsive design | 10% | Viewport sweep 320–2560px, overflow/overlap evidence |
| Technical SEO | 10% | Metadata, canonical, robots, sitemap, status codes, indexing protection |
| AEO and GEO | 7% | Direct answers, entity consistency, cited facts, crawler-policy notes |
| Accessibility | 10% | Automated axe/Lighthouse plus manual keyboard/semantics checks |
| Performance | 10% | Lab Lighthouse and CWV measurements with environment stated; lab vs field separated |
| Code quality | 8% | Lint/type checks, review findings |
| Functionality | 8% | E2E/functional test results, console/network error inspection |
| Conversion optimization | 6% | Form and CTA tests with mock data, no dark patterns |
| Security and privacy | 6% | Defensive config review, secret scan, consent notes |
| Content quality | 4% | Accuracy review, no fabricated claims |
| Production readiness | 3% | Build, headers, error pages, backup/rollback plan |

## Final checklist (section 94)

Verify with concrete evidence: parent config exists; department responsibilities defined; multiple specialist agents configured; agent definitions discoverable; permissions scoped; subagent delegation tested; parallel execution tested; parent-child communication works; completion reports reach parent; skill discovery tested; relevant skills activate; browser tools tested; research tools tested; shared file conflicts controlled; task tracking operational; independent review workflow operational; failure recovery considered; documentation matches configuration; existing user files protected; unsupported capabilities identified; representative multi-agent workflow demonstrated.

## Report structure

Baseline score (if available), final score, evidence per category, improvements made, remaining problems, recommended next actions, and explicit approval status (APPROVED / CHANGES_REQUESTED / BLOCKED). Never hide critical failures behind a high overall score.
