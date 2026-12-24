# Dependency Map

| Upstream (must complete first) | Downstream | Reason |
|---|---|---|
| Business analysis & approved visual direction | Page implementation & copywriting | Prevents conflicting messaging and design languages |
| Design tokens & CSS architecture | Component library & page styling | Single source of truth before widespread styling |
| Information architecture & content structure | Page metadata & internal linking | Avoid duplicate targeting and orphan pages |
| API contracts (request/response) | Frontend integration & backend implementation | Prevent mismatched integrations |
| Database schema | Migrations & ORM/data validation | Data integrity; no destructive changes without authorization |
| Completed functionality | QA regression, browser verification, final review | Evidence-based acceptance |
| Independent review & defect correction | Parent final acceptance | CRITICAL defects must be closed first |

Parallel-safe: GitHub skill discovery, official docs research, competitor research, design research, SEO research,
existing repository audit, accessibility baseline, performance baseline, dependency inventory, browser capability discovery.
