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
| 2026-12-27 | Launch Diagnostics only in the verified `public_html/diagnostics` root with a dedicated database and private config/storage; import 60 active priced tests but no demo accounts, patients, reports or seeded booking slots | Preserve Foundation and local data, avoid destructive `schema.sql` and demo seeders; mark booking and transactional QA pending rather than invent operational availability | website-cto |
| 2026-12-27 | Disable simulated online payments in production at UI and API layers | The old code marked an appointment paid without a gateway transaction; keep cash/pay-at-lab pending until staff verifies receipt. Real online payments require approved gateway integration and webhook reconciliation. | website-cto |
| 2026-12-27 | Use a scrollable disclosure-style mobile menu, not a modal dialog | Preserves native Tab flow to content; Escape, outside click, route-change focus and responsive resize are managed without trapping keyboard users | website-cto |
| 2026-12-27 | Lab Visit is removed; only home visit (home_collection) is a valid collection method | User confirmed Lab Visit is unavailable; backend validation, booking UIs, labels, schema enum and seed data were cleaned together | website-cto |
| 2026-12-27 | Invoice subtotal/discount/total are computed from appointment items (total = subtotal - discount) | Booking summary and invoice must show the same discount calculation; the old invoice INSERT was malformed and hardcoded discount 0 | website-cto |
