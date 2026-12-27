# Avinya Healthcare Platform — Implementation Plan

**Status:** In progress / phased; not a production-ready completion claim.
**Current codebase:** React/Vite + Core PHP/PDO + MySQL. The user brief calls this Laravel, which does not match the repository. Retain the existing stack.

## Phase 0 — Safety and audit (completed for repository; production audit blocked)

- Inspect routes, frontend layouts, API route table, schema, migrations, seeders, QA, deployment and Markdown inventory.
- Record that the live database was not inspected or changed.
- Record partner claims and assets requiring partner/owner authorization.
- Preserve current production test catalogue and bookings; never replay development seeders.
- Deliver: `PROJECT_AUDIT_REPORT.md`, `EXISTING_ARCHITECTURE.md`, `DATABASE_AUDIT_REPORT.md`, `PARTNER_INTEGRATION_AUDIT.md`.

## Phase 1 — Authorized homepage partners

- Owner authorized public identification of the listed companies as Avinya Diagnostics partners on 27 December 2026.
- Homepage uses partner names and official-site logo assets; this does not establish service categories, booking integration, prices or availability.
- Owner explicitly confirmed to exclude Avinya Care Foundation from the Diagnostics surface for now.

## Phase 2 — Additive provider data and admin permissions

- Add partner table and stable keys/categories; add catalog mappings with a many-to-many relation for mixed packages.
- Add nullable provider ID/name snapshots on booking line items and typed enquiries; do not infer old history.
- Add insurance-enquiry records with request status separate from provider-confirmed policy, only after scope is approved.
- Add PHP route/controller/service and permission codes only after privacy/access scope is reviewed.
- Add migrations with no seed, delete, reseed or catalogue-price rewrite. Validate on a disposable DB copy.

## Phase 3 — Public service pages

- `/cancer-screening` and `/cancer-awareness`: clinician-reviewed education, screening-vs-diagnosis disclaimer, link to current catalogue; no proposed package is published as available without provider/clinical approval.
- `/health-packages` and `/cancer-screening/packages`: show only currently approved DB packages; no hardcoded suggested pricing or fabricated package composition. An internal, unpriced candidate bundle may remain in `draft` status for clinician review only; it is not public or bookable.
- `/insurance`: publish verified AVC Dhanam content only after its official source and responsible consultant/service scope are confirmed; until then keep an enquiry/info placeholder unpublished or link-only.

## Phase 4 — Typed enquiries and admin

- Insurance forms have an independent route/type, generated enquiry ID, validation, rate limiting, consent, audit log, assignment, status transitions and notifications.
- A submitted request is not a confirmed hospital appointment, insurance approval, quote or policy.
- Add permission-gated admin modules after backend contracts are stable; frontend route guards are not authorization.

## Phase 5 — Contact and brand configuration

- Owner explicitly approved `7447441116` for Avinya Diagnostics on 2026-12-27. Canonical frontend, SEO, contact UI, report UI, generated llms, seed defaults and current brand instructions are synchronized in source.
- Existing live database setting and FAQ content require an additive migration and separately authorized deployment before the hosted site changes. Never apply it to live without explicit release approval.
- Do not label an Avinya number as a partner contact or WhatsApp unless verified.

## Phase 6 — Images

- Inventory all current assets and references; do not remove until dependency search confirms unused.
- Use authorized partner logos as files. Generate original, non-branded editorial healthcare photography if needed; do not depict partner premises/staff/equipment as authentic.
- Optimize AVIF/WebP where supported, maintain responsive dimensions/alt text/lazy loading, test crops/CLS and duplicate hashes.
- Record all asset paths, dimensions, formats and rights state in `IMAGE_GENERATION_REPORT.md`.

## Phase 7 — QA, docs, release

- Extend `tests/qa/` for partner mapping, enquiry routing, RBAC/IDOR, payment separation, and responsive pages.
- Run all API/security/performance and Playwright suites; never mark unexecuted checks PASS.
- Re-scan every Markdown file and check internal links, commands, routes and actual implementation state.
- Review the full diff; commit locally. Do not deploy, run a live migration, change live payment settings, or seed production without separate explicit authorization.

## Current blockers and decisions

| Blocker | Required input | Safe interim behavior |
|---|---|---|
| Partner scope and logo reuse terms | Confirmed relationship scope and logo-use terms | Partner identification is owner-authorized; do not infer services, booking arrangements or availability. Logo asset reuse terms remain separately unverified. |
| AVC Dhanam facts | Official page/service brochure, regulator/company details as applicable, verified enquiry route | Do not list products, rates or claim advisory/licensing scope. |
| Cancer/health package clinical review | Provider/clinician-approved item sets, eligibility, preparation, pricing, location and follow-up | Keep proposed templates out of the purchasable catalogue. |
| Dr Agarwal's routing | Confirmation of Virar service availability and enquiry recipient/process | Link to official site; do not call a link click or enquiry a confirmed appointment. |
| Partner logo assets | Asset-specific usage terms | Use authentic source assets only; do not synthesize logos. |
| New Avinya phone number | Owner approved `7447441116` on 2026-12-27 | Source/docs are synchronized; migration is authored but not run, so DB-backed deployed content remains unverified/unchanged. |
| Live database audit | Owner-authorized read-only connection/inventory | No live DB claims or writes. |

## Execution status

Audit reports and phased plan were written; the authorized partner carousel and contact-source updates are implemented in source. The eye-procedure feature has since been removed at the owner’s request. No database was inspected or changed during its removal, so actual database state is unknown. No live migration or deployment has occurred.
