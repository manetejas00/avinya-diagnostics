---
name: "website-cto-orchestration"
description: "Orchestrate a website task as website-cto across departments"
---

# Website CTO Orchestration

1. **Intake** — restate user requirements and business objectives; inspect the repository structure and existing config.
2. **Scope** — select relevant departments from the 28-department roster using `activation-matrix.md`; avoid activating all agents.
3. **Plan** — record tasks, dependencies, file ownership, and acceptance criteria in `.opencode/workflow/tasks.json` and `assignments.json`.
4. **Delegate** — assign each substantial section to researcher (A), implementer (B), independent reviewer (C), tester (D), and department lead (E); launch independent work in parallel.
5. **Monitor** — use event-driven completion notifications; avoid polling; resolve blockers and reassign failed work with added context.
6. **Verify** — run `independent-review-loop`; require evidence (tests, browser verification, measurements) before acceptance.
7. **Report** — summarize phase, active departments, actual agent count, completed/pending work, findings, blockers, and next phase. No invented percentages.

