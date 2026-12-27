# Existing Project Audit Report

**Audit date:** 2026-12-27 (repository state following commits `71e8b22`, `a4f40e5`, `1d09539`)
**Scope:** Existing Avinya Diagnostics repository only; no live database writes, production configuration reads, or production data edits performed.

## Executive findings

- This is an existing **React 18 + Vite + React Router frontend, Core PHP 8/PDO API, and MySQL** app. The master prompt's description of a Laravel backend is inaccurate. A Laravel rewrite is not warranted.
- Existing functionality includes a diagnostic-test catalogue, test packages, patient authentication, cart, appointment booking, home collection, patient portal, staff/admin modules, test pricing, samples/reports, invoices/payments, CRM and audit logs.
- The prior QA pass was executed locally: API suite **134/135 PASS** (the remaining failure is dependency advisory SEC-17); Playwright browser suite **26/26 PASS**; production build passed with a bundle-size warning. This is not a production load/security certification.
- Temporary payment simulation exists and is production-guarded. No live gateway is integrated.
- At audit time the homepage showed a Suburban Diagnostics logo marquee and “Tests done by Suburban Diagnostics.” The owner chose neutral link-out wording only; source code now removes the logo and affiliation/service wording. It does not create a partner registry, service attribution system, eye-care or insurance workflow, nor an admin-managed partner module.
- The owner explicitly approved `7447441116` as the Avinya Diagnostics contact on 2026-12-27. Canonical source/docs are synchronized; existing database settings and already-deployed output require a separately authorized release/migration before the hosted site changes.
- Independent review found the SEO fallback still used a temporary Cloudflare tunnel hostname. The fallback was changed to the configured Diagnostics site origin; a no-environment production build and JSON-LD parse assertion now verify the generated origin. No deployment was performed.
- No live DB credentials or live DB row inventory were inspected. `database/schema.sql` and the local QA/development environment are not proof of live schema/data.

## Repository and deployment state

- Git branch: `main`; recent commits include QA/payment simulation and Suburban homepage logo strip. The working tree was clean at audit start.
- The app is deployed to a Hostinger document root and the user previously authorized specific frontend deployments. **This new master prompt explicitly says do not deploy automatically**, so no deployment is authorized by this prompt.
- `.env` is private/ignored. Do not inspect or echo live secret values.
- Production seeder/migration execution is specifically unsafe without review: `database/seeders.sql` is a development/demo seed with fixed identifiers and demo credentials; do not run it on a populated live database.

## Findings by area

| Area | Existing state | Gap / risk | Audit evidence |
|---|---|---|---|
| Frontend routes | Public (`/`, `/tests`, `/packages`, `/book`, etc.), patient `/account/*`, staff `/admin/*` | No `/partners`, `/cancer-screening`, `/cancer-awareness`, `/eye-care`, `/insurance`, or typed enquiry routes | `src/App.jsx` lines 100–173 |
| Frontend architecture | Shared `PublicLayout`, `PatientLayout`, `AdminLayout`; route-level SEO component; reusable cards/forms/modals | Partner/service attribution component/data model absent | `src/layouts/PublicLayout.jsx`, `src/components/common/Seo.jsx` |
| API architecture | Core PHP controllers, services, route table; PDO/prepared statements | No multi-provider/service enquiry endpoints identified | `backend/routes/api.php` |
| Auth/RBAC | Bearer tokens, hashed in DB, roles and permission codes; permission-gated admin routes | No partner-management role/permissions; do not expose partner data via frontend-only controls | `database/schema.sql`, `backend/routes/api.php`, `src/components/common/RequireAuth.jsx` |
| Database | Relational schema with roles, users, tests, categories, packages/items, appointments/items, samples, reports, invoices, payments, CRM and contact messages | No partner table/provider attribution on tests/packages/appointment line items; no eye/insurance typed enquiries; no separate donation ledger | `database/schema.sql` |
| Catalogue/pricing | Existing test/category/package records and pricing workflows; booking item snapshots are represented in `appointment_tests` | Do not replace or duplicate real catalogue/prices; no verified cancer/eye/insurance product price list was supplied | `database/schema.sql`, `src/pages/admin/AdminPricingPage.jsx`, existing catalogue routes |
| Booking/payment | Diagnostic appointment booking, date/slot/address, COD/Card/Online QA simulation, patient history, admin payment management | No eye appointment confirmation workflow or partner-specific booking routing; no gateway | `backend/services/AppointmentService.php`, `PaymentService.php`, `src/pages/public/BookAppointmentPage.jsx` |
| Contact/enquiries | Generic website contact endpoint and CRM lead workflow | No separate eye enquiry or insurance lead records, status lifecycle, partner assignment, or typed audit evidence | `backend/routes/api.php`, contact/CRM controllers/services |
| Images | Avinya brand assets and diagnostic/home-collection imagery; Suburban PNG now present | Hospital/AVC/Foundation user-attached logo originals are not available as repo files; no authorization metadata/asset inventory | `public/`, `public/images/partners/` |
| Documentation | 400+ project/agent/history Markdown files; prior full inventory at `DOCUMENTATION_AUDIT_REPORT.md` | Re-audit required for current partner/service model; historical reports must remain clearly historical | Markdown inventory and source docs |
| QA | API suites, Playwright browser E2E and build scripts exist | No tests for future typed partner, eye or insurance workflows yet | `tests/qa/` |

## Partner and medical-content safety

Official pages were reviewed for the partner research. Suburban's official homepage describes diagnostics, health check-ups and home healthcare, and includes a center-locator/booking flow. Dr Agarwal's official Virar page lists its branch and services and notes appointment availability depends on specialists/services. AVC Dhanam's official URL did not return usable page content in this audit. The Foundation website describes awareness/navigation/support but does not establish a contract or shared operations with Avinya Diagnostics.

The user has specified the intended provider mapping. That is an implementation requirement, **not evidence of a signed agreement, operational capacity, service availability at a particular location, approved price or permission to use each logo**. Do not publish these stronger assertions until documentary/business approval is recorded. Proposed cancer screening lists/packages are not approved medical content and should not be listed as available/diagnostic recommendations without clinician and provider review.

## Immediate recommendations

1. Keep existing Core PHP/React/MySQL architecture.
2. Deliver a data-driven partner registry and additive provider attribution model; preserve booking-time provider and amount snapshots.
3. Use separate typed eye/insurance enquiry workflows with server-side permission checks; do not treat requests as confirmed provider appointments.
4. Use only supplied official logos that are available as files and authorized. Do not generate/recreate logos.
5. Treat partner content, clinical packages, insurance products, prices, availability, contact channels and cross-company relationships as approval-gated.
6. Add new tests for each new endpoint/UI flow and preserve existing QA suites.
7. No production schema/seeder/deploy action without backup, reviewed migration, explicit approval and live-data preflight.
