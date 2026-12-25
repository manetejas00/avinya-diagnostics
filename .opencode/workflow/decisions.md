# Architecture and Coordination Decisions

Initialized 2026-12-24T17:46:55Z by `website-cto` from master prompt sections 50–95.

| Date | Decision | Rationale | Owner |
|---|---|---|---|
| 2026-12-24 | Three-layer hierarchy: `website-cto` → 28 leads → 252 specialists | OpenCode V2 supports Markdown agents and Markdown agent definitions and `experimental.subagent_depth: 3`; parent delegates directly to leads and specialists per §50 | website-cto |
| 2026-12-24 | Read-only permissions for reviewer, researcher, analyst, and tester agents | Independent review and evidence requirements; implementers cannot review their own work | website-cto |
| 2026-12-24 | Destructive shell commands denied across all agents | Protect existing user files and prevent unapproved external changes | website-cto |
| 2026-12-25 | Install `docs/AVINYA_DIAGNOSTICS_MASTER_PROJECT.md` as authoritative project instructions + `avinya-brand-governance` skill | Only confirmed brand facts (name, slogan, phone, Instagram, Facebook) may be published; no invented email, address, services, accreditations, stats or testimonials | website-cto |
| 2026-12-25 | Remove consent-less upstream Tawk.to chat embed | Third-party script belongs to upstream author and loads on every route without consent | website-cto |
| 2026-12-25 | Hold exact logo replacement as BLOCKED-LOGO-01 | User must save `1F4A41EB-B9DF-4A32-B96D-4F88D11FDE00.png` in workspace; never redraw or substitute official artwork | website-cto |
| 2026-12-26 | Resolve profile-less patient accounts via account-derived, transactional `PatientService::ensureByUserId()` in `PatientController::context()` + defensive frontend error handling; do NOT restore seeded demo patient records | User requires the signed-in account to book successfully; auto-provisioning from authoritative `users` fields fixes all `/patient/*` journeys without reintroducing purged demo business records or inventing data; audit-logged and idempotent | website-cto |
