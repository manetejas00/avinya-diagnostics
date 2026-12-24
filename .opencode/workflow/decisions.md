# Architecture and Coordination Decisions

Initialized 2026-12-24T17:46:55Z by `website-cto` from master prompt sections 50–95.

| Date | Decision | Rationale | Owner |
|---|---|---|---|
| 2026-12-24 | Three-layer hierarchy: `website-cto` → 28 leads → 252 specialists | OpenCode V2 supports Markdown agents and Markdown agent definitions and `experimental.subagent_depth: 3`; parent delegates directly to leads and specialists per §50 | website-cto |
| 2026-12-24 | Read-only permissions for reviewer, researcher, analyst, and tester agents | Independent review and evidence requirements; implementers cannot review their own work | website-cto |
| 2026-12-24 | Destructive shell commands denied across all agents | Protect existing user files and prevent unapproved external changes | website-cto |
