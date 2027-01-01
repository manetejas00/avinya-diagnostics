# Existing Architecture — Avinya Diagnostics

**Reviewed:** 2 January 2027
**This document describes checked-in code on `feature/avinya-complete-website-redesign`, not an assertion that live production is identical.** Historical Vite-era findings are preserved in `docs/RESPONSIVE_QA_REPORT.md`, `docs/archive/`, and QA reports marked "historical".

## Stack and runtime

- **Public frontend:** Next.js 16 App Router (`output: 'export'` outside development), React 19, TypeScript, Tailwind CSS v4, lucide-react. Scripts: `npm.cmd run dev` (port 3006), `npm.cmd run build` (`snapshot-catalogue.mjs && next build` → `out/`), `npm.cmd start` (`npx serve out`), `npm.cmd run dev:api` (PHP built-in server on port 8000).
- **Admin frontend:** existing React admin views preserved in `app/admin/_views/*` and `app/admin/layout.jsx` with staff `RequireAuth` + RBAC wrappers; `lib/router-compat.tsx` shims React Router APIs over `next/navigation`. Admin auth is unchanged.
- **Backend:** Core PHP 8/PDO (not Laravel); front controller `backend/index.php`; dev router `backend/router.php`; routes in `backend/routes/api.php`; controllers in `backend/controllers/`; business logic in `backend/services/`.
- **Database:** MySQL/InnoDB schema `database/schema.sql`; development seed `database/seeders.sql`; incremental SQL migrations in `database/migrations/`.
- **Hosting:** Next.js static export `out/` plus PHP API on Hostinger (Apache); release built by `deploy/build-hostinger.sh`, rewrite rules in `deploy/hostinger-public-htaccess`. No Node process in production.

## Public frontend boundaries

- `content/site.ts` — approved brand facts, navigation labels, service/FAQ content and cross-website Foundation links (single source of truth for cross-site URLs).
- `app/(site)/layout.tsx` — skip link, `SiteHeader`, `<main>`, `SiteFooter`, `MobileActionBar`.
- `app/(site)/` — public static routes including `/tests`, `/tests/[slug]`, `/health-packages`, `/cancer-screening`, `/eye-care`, `/insurance`, `/consultation`, `/service-areas`, `/mri-scan`, `/ct-scan`, `/services`, `/about`, `/faqs`, `/contact`, `/ngo-support`.
- `lib/whatsapp.ts` + `components/site/EnquiryButton.tsx` — contextual enquiry links; WhatsApp only when `NEXT_PUBLIC_WHATSAPP_NUMBER` is set to a verified Diagnostics number, otherwise `tel:` labelled `Call to enquire`.
- `lib/catalogue.ts`, `lib/fuzzy.ts`, `scripts/snapshot-catalogue.mjs`, `components/search/TestSearch.tsx` — read-only catalogue snapshot and client-side autocomplete.
- `app/robots.ts`, `app/sitemap.ts`, `lib/meta.ts`, `public/llms.txt` — generated SEO metadata and AI-discovery text; no conflicting `public/robots.txt` or `public/sitemap.xml`.
- `lib/brand.js` — brand facts and `STAFF_ROLES` for admin auth; cross-site Foundation links live only in `content/site.ts`.

## Backend boundaries

- `backend/routes/api.php` registers public catalogue/meta/FAQ routes plus auth, patient and admin route groups.
- API controllers handle HTTP request/response; service classes own business logic and transactions.
- Authentication uses bearer tokens; authorization is checked server-side by role/permission and resource ownership.
- Database calls go through the PDO `Database` wrapper using bound parameters.
- Report files are stored privately and downloaded through authenticated endpoints.

## Existing domain model (high level)

`roles`, `permissions`, `role_permissions`, `users`, `auth_tokens`, `patients`, `collection_staff`, `test_categories`, `tests`, `test_packages`, `test_package_items`, `time_slots`, `laboratory_settings`, `appointments`, `appointment_tests`, `appointment_status_history`, `sample_collections`, `laboratory_samples`, `reports`, `report_files`, `invoices`, `payments`, `notifications`, `contact_messages`, `faqs`, `audit_logs`, `rate_limits`, `crm_leads`, `crm_activities`, plus import/sequence tables.

## Public vs. internal flows

1. Public visitors browse tests, packages, cancer screening guidance, eye care, insurance guidance and coming-soon imaging pages without login or forms; enquiries go directly to phone (or WhatsApp once confirmed).
2. Internal staff use the preserved admin console at `/admin/*` behind staff authentication and RBAC; backend admin/patient endpoints remain unchanged.
3. Legacy public URLs (`/login`, `/register`, `/book`, `/cart`, `/track`, `/account/*`) are removed from the public app and receive 301 redirects to `/` via `deploy/hostinger-public-htaccess`.
4. Payment simulation remains a local/QA backend capability (`PAYMENT_MODE=simulation`), never a public checkout; no live payment gateway is connected.

## Migration and data safety

- `database/seeders.sql` is for a fresh development/QA database and contains fictional records. It is not a production-upgrade script.
- Additive migrations must be idempotent/guarded where feasible, tested against a disposable copy, and never silently reseed or rewrite existing history.
- No live production schema or row counts were inspected for this architecture note. Existing production data must be inventoried/backed up before a migration.

## Verification and limitations

- `npx tsc --noEmit`, `npm.cmd run build`, `npm.cmd run test:unit` and `npm.cmd run test:contract` are the current local checks.
- Live-database API suites (`tests/qa/run-all.mjs`) and Playwright browser suites (`tests/qa/browser-e2e.mjs`) target the legacy Vite/public-booking flows and require an isolated PHP API + MySQL; they are not the current public frontend QA gate.
- Lighthouse, cross-browser device testing and production deployment were not verified in this checkout.
