# Existing Architecture — Avinya Diagnostics

**Reviewed:** 2026-12-27
**This document describes checked-in code, not an assertion that live production is identical.**

## Stack and runtime

- **Frontend:** React 18, Vite, React Router 6, Axios, Lucide icons, Recharts, react-hot-toast. `package.json` scripts: `npm run dev`, `npm run build`, `npm run preview`, and local PHP `npm run api`.
- **Backend:** Core PHP 8/PDO (not Laravel); front controller `backend/index.php`; dev router `backend/router.php`; routes in `backend/routes/api.php`; controllers in `backend/controllers/`; business logic in `backend/services/`.
- **Database:** MySQL/InnoDB schema `database/schema.sql`; development seed `database/seeders.sql`; incremental SQL migrations in `database/migrations/`, applied via the repository migration runner.
- **Hosting:** static Vite output plus PHP API; Hostinger deployment scripts/docs exist. Production deployment is a separate approval-gated operation.

## Frontend boundaries

- `src/App.jsx` composes routes.
- `src/layouts/PublicLayout.jsx` owns public nav/footer; `PatientLayout` and `AdminLayout` own authenticated shells.
- Public page components live in `src/pages/public/`; patient pages in `src/pages/patient/`; staff pages in `src/pages/admin/`.
- `src/components/common/` contains shared UI (including `Seo`, `Modal`, `InvoiceModal`, `RequireAuth`).
- `src/lib/brand.js` centralizes Avinya name, slogan, phone, and social URLs.
- SEO canonical origin uses `SITE_URL` / `VITE_SITE_URL` when set and otherwise falls back to the configured Diagnostics site origin in `src/lib/seo.js`, `vite.config.js`, and `scripts/generate-seo.mjs`.
- `src/lib/api.js` centralizes Axios calls and short TTL GET caching; successful mutations clear GET cache.
- Existing booking state/cart integration is in contexts and public booking/cart pages.

## Backend boundaries

- `backend/routes/api.php` registers public, auth, patient, and admin route groups.
- API controllers handle HTTP request/response concerns; service classes own business logic and transactions.
- Authentication uses bearer tokens; authorization is checked server-side by role/permission and resource ownership.
- Database calls go through the PDO `Database` wrapper using bound parameters.
- Report files are stored privately and downloaded through authenticated endpoints.

## Existing domain model (high level)

`roles`, `permissions`, `role_permissions`, `users`, `auth_tokens`, `patients`, `collection_staff`, `test_categories`, `tests`, `test_packages`, `test_package_items`, `time_slots`, `laboratory_settings`, `appointments`, `appointment_tests`, `appointment_status_history`, `sample_collections`, `laboratory_samples`, `reports`, `report_files`, `invoices`, `payments`, `notifications`, `contact_messages`, `faqs`, `audit_logs`, `rate_limits`, `crm_leads`, `crm_activities`, plus import/sequence tables.

## Existing flows

1. Public users browse active diagnostic tests/packages; cart prices are validated by API.
2. Registered patients book appointments; server validates date/slot/item availability, persists appointment/item price snapshots and payment/invoice records transactionally.
3. Patient area exposes own appointments, reports, invoices, notifications and profile.
4. Staff modules manage appointments, home collections, samples, reports, catalogue, pricing, users, settings, contact, CRM and audit logs according to permissions.
5. Payment mode supports disabled/default and local QA simulation. No payment gateway is connected.

## Current partner boundary and gap

The homepage currently displays the Suburban Diagnostics logo and an attribution caption; there is no relational provider directory, no provider foreign key on tests/package records or appointment item snapshots, and no partner-specific workflow. Do not infer a formal agreement or historical partner assignment from this visual section. New partner/service records should be introduced additively and booking-time partner attribution must be snapshotted.

## Migration and data safety

- `database/seeders.sql` is for a fresh development/QA database and contains fixed IDs and well-known demo credentials. It is not a production-upgrade script.
- Additive migrations must be idempotent/guarded where feasible, tested against a disposable copy, and never silently reseed or rewrite existing history.
- No live production schema or row counts were inspected for this audit. Existing production data must be inventoried/backed up before a migration.

## Known QA evidence and limitations

- Last recorded local API run: 135 cases; 134 passed, 1 dependency advisory failed.
- Last recorded browser run: 26/26 passed.
- Local production build passed with a large-chunk warning.
- These results predate the requested cancer/eye/insurance/partner changes and do not validate those future features.
