# QA Audit Report — Avinya Diagnostics

**Audit date:** 2026-12-27
**Scope:** Full-stack audit of the Avinya Diagnostics web application (React/Vite frontend + PHP 8.6 API + MySQL 8 database) ahead of end-to-end QA, payment-simulation validation and production-readiness review.
**Mode:** Local development environment only (`APP_ENV=development`, DB `avinya_diagnostics`). No production systems were modified.

> Domain mapping used throughout QA: the app is a **diagnostic laboratory** platform, not e-commerce.
> "Catalogue/products" = tests, packages and categories. "Stock/availability" = test status, home-collection
> availability, time-slot capacity and daily capacity. "Orders" = appointments. "Shipping/COD" = home sample
> collection / pay-on-collection. Payment methods under test are records, not real transactions.

---

## 1. Architecture Overview

| Layer | Technology | Location |
|---|---|---|
| Frontend SPA | React 18, Vite 5, react-router-dom 6, axios, lucide-react, react-hot-toast, recharts | `src/`, `vite.config.js`, `index.html` |
| Backend API | Core PHP 8.6 (no framework, custom PSR-4-like autoloader in `backend/config/bootstrap.php`) | `backend/` |
| Database | MySQL 8.0 (`avinya_diagnostics`), InnoDB, utf8mb4, 42 tables | `database/schema.sql`, `database/migrations/` |
| Static hosting | Vite build → `dist/`; PHP API served under `/api` | `vite.config.js`, `public/` |
| Serving (local QA) | `php -S 127.0.0.1:8000 -t backend backend/router.php` and `vite --port 5173` (proxy `/api` → 8000) |

**Backend internals:** `backend/index.php` → `config/bootstrap.php` → `routes/api.php` (lightweight `Router`). Shared helpers
in `backend/helpers/` (`Database`, `Auth`, `Request`, `Response`, `Router`, `Validator`, `Upload`, `Audit`, `Logger`,
`Constants`, `Pagination`, `Cors`, `HttpException`, …). 14 controllers in `backend/controllers/`, 13 services in
`backend/services/`. `Response::paginated` returns `{success, message, data, pagination}`; errors return
`{success:false, message, errors?}` with 4xx/5xx status.

**Database:** 42 tables including `users`, `roles`, `permissions`, `role_permissions`, `auth_tokens`, `patients`,
`family_members`, `tests`, `test_categories`, `test_packages`, `test_package_items`, `time_slots`, `blocked_dates`,
`appointments`, `appointment_tests`, `appointment_status_history`, `sample_collections`, `sample_tracking`,
`invoices`, `invoice_items`, `payments`, `reports`, `report_files`, `notifications`, `settings`, `faqs`,
`contact_messages`, `crm_leads`, `crm_activities`, `audit_logs`, `schema_migrations` (plus related CRM/import tables).
Migrations are numbered SQL files in `database/migrations/`; applied filenames are recorded in `schema_migrations`.

**Auth:** Bearer tokens (64-hex, hashed with SHA-256 in `auth_tokens`, expiry + revocation). `Auth::resolve()` loads
user, role name and permission codes on every request. Permissions are enforced in controllers with
`Auth::requirePermission(...)`; role-scoped restrictions exist for `collection_staff` (only assigned appointments /
samples). Public booking is not open: `/book` requires a signed-in patient (`RequireAuth roles=['patient']`) or
staff with `appointments.create` (routed to `/admin/appointments/new`).

---

## 2. Frontend Inventory

- **46 pages**: 17 public (incl. 404), 8 patient, 24 admin; 12 common components, 4 CRM components, 3 layouts, 3 contexts
  (`AuthContext`, `CartContext`, and a UI/theme context), 1 hook (`useApi`), 6 lib modules.
- **Routing** (`src/App.jsx`): public routes (`/`, `/about`, `/services`, `/tests`, `/tests/:id`, `/packages`,
  `/packages/:id`, `/home-collection`, `/cart`, `/contact`, `/faqs`, `/track`, `/login`, `/register`, `/book`, `*`);
  patient area `/account` (`index`, `appointments`, `appointments/:id`, `family`, `reports`, `invoices`,
  `notifications`, `profile`) guarded by `RequireAuth roles=['patient']`; admin area `/admin/*` guarded by
  `RequireAuth permission=...` (dashboard, crm, crm/leads, crm/leads/:id, crm/activities, appointments, appointments/new,
  appointments/:id, home-collections, samples, reports, payments, tests, tests/import, pricing, categories, packages,
  patients, users, collectors, settings, faqs, contact-messages, audit-logs).
- **API client** (`src/lib/api.js`): axios base `/api`, token key `tpl_auth_token` in localStorage, 30-s GET cache with
  in-flight de-dupe and retry, 401 emits `tpl:unauthorized` causing AuthContext logout.
- **Cart** (`CartContext`): localStorage key `avinya_cart_v1`; deep links `/book?test=` / `/book?package=` add items
  after validation against `POST /public/cart/validate`.

### Frontend payment touchpoints (updated for simulation mode)
| File | Behaviour |
|---|---|
| `src/pages/public/BookAppointmentPage.jsx` | Options driven by `meta.payment_simulation`: simulation → COD / Card / Pay Now (default `cod`); otherwise Pay at Lab / Cash (default `pay_at_lab`). Review step shows chosen Payment method. Honest copy states simulation is QA-only. |
| `src/pages/admin/AdminAppointmentNewPage.jsx` | Staff booking: same meta-driven options and copy. |
| `src/pages/admin/AdminPaymentsPage.jsx` | Filter + edit-modal method options from `meta.payment_methods`; copy is mode-aware. |
| `src/pages/admin/AdminAppointmentDetailPage.jsx` | Record-payment modal method options from `meta.payment_methods`; mode-aware note. |
| `src/components/common/InvoiceModal.jsx` | Lists payment records (method label, reference, amount, status, paid_at) and prints the simulation `notes` when present. |

---

## 3. API Inventory (by area)

Full route table is in `backend/routes/api.php`; summary:

- **System:** `GET /health`.
- **Public (no auth):** `GET /public/home`, `/public/categories`, `/public/tests` (search, category, sort, popular,
  home_collection, pagination), `/public/tests/{id}`, `/public/packages`, `/public/packages/{id}`, `/public/faqs`,
  `/public/time-slots?date=`, `/public/meta` (option lists + public settings + payment-mode flags),
  `POST /public/contact`, `POST /public/cart/validate`, `GET /public/track/{ref}`.
- **Auth:** `POST /auth/register`, `/auth/login`, `/auth/logout`, `POST /auth/change-password`, `GET /auth/me`.
- **Patient (Bearer, patient role):** profile GET/PUT; family-members GET/POST/PUT/DELETE; appointments
  GET/POST; appointments/{id} GET; cancel POST; track GET; reports GET and download; invoices GET and show;
  payments GET; notifications GET, read-all, read-one.
- **Admin (Bearer + permission):** dashboard; CRM meta/summary/leads CRUD/activities CRUD/convert; appointments CRUD,
  export, home-collections, status, reschedule, assign-agent, cancel, receipt, collection-staff; patients list/create/show/update;
  categories CRUD; tests CRUD, bulk-pricing, import template/history/preview/import/errors; packages CRUD;
  time-slots CRUD; samples list/show/assign/status; reports list/show/upload/verify/publish/deliver/download/file;
  payments list/update and invoices list/show; users CRUD + reset-password, roles, collectors; settings GET/PUT,
  blocked-dates GET/POST/DELETE; contact-messages GET/PUT; faqs CRUD; audit-logs.

**Role permission matrix (from DB):**
- `super_admin`, `lab_admin`: all permissions in the list (incl. `users.manage`, `settings.manage`, `tests.manage`,
  `payments.manage`, `reports.publish`).
- `crm`: appointments, patients, payments, CRM, contact, dashboard, `tests.view`, `reports.view` (no tests/settings/users manage).
- `lab_technician`: dashboard, `appointments.view/status`, `samples.view/update`, `reports.view/manage/verify`, `tests.view`.
- `collection_staff`: dashboard, `appointments.view`, `samples.view/update` (restricted to assigned records).
- `patient`: no admin permissions; patient routes use role checks.

---

## 4. Payment Flow Audit (pre-change findings)

- Booking is created by `AppointmentService::create()` inside a DB transaction after `validateBookingInput()`.
  It locks the slot `FOR UPDATE`, enforces slot capacity and daily capacity, rejects duplicate active booking for the
  same patient/date/slot (409), inserts appointment, appointment_tests, status history, sample collection/tracking,
  invoice, payment, report row, notification and audit log.
- **Before this QA task**, payment methods were `cash`, `online`, `pay_at_lab`. Online was blocked in production in
  two places (`AppointmentService::validateBookingInput`, `PaymentService::updatePayment`) and in development marked
  paid immediately with `SIM-…` reference; cash/pay_at_lab stayed `pending`. There was no config switch, no dedicated
  `PaymentService` simulation API, `cod`/`card` were not valid enum values, and production safety was implicitly tied
  to `APP_ENV` strings rather than explicit mode configuration.
- No live payment gateway is integrated (by design and per task instruction); real card/online payments do not exist.
- Admin payment update (`PUT /admin/payments/{id}`) validated `method in cash,online,pay_at_lab`, updated payment,
  appointment and invoice status, created a patient notification, and wrote an audit log.
- `payments` table had no unique constraint on `appointment_id`; the create path already only inserted one payment.

### Payment simulation implemented for QA (Phase 2)
- **Config:** `PAYMENT_MODE` (`disabled` default | `simulation`) + `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION`
  (default `false`). `PaymentService::mode()` returns `simulation` only when configured **and** (`APP_ENV !== production`
  **or** the explicit opt-in is `true`). In production without opt-in, simulation is silently downgraded to `disabled`.
- **Centralised `PaymentService` API:** `mode()`, `isSimulationMode()`, `validatePaymentMethod()`,
  `simulateSuccessfulPayment()`, `resolveBookingPayment()`, `createPaymentRecord()`, `updatePaymentStatus()`,
  `getPaymentDetails()` (alias of `paymentDetail()`). Booking and admin updates both go through these helpers.
- **Methods:** `cod` (Cash on Delivery), `card` (Card Payment), `online` (Pay Now / Online Payment) plus legacy
  `cash` and `pay_at_lab` for existing records and staff edits. In simulation mode all methods resolve to
  `status = paid` with reference `SIM-<appointment_ref>-<random>` and notes
  `SIMULATED <label> payment (PAYMENT_MODE=simulation, QA only - no real money moved)`; appointment, payment and
  invoice status are consistent. Outside simulation mode, card/online are rejected (422) and bookings remain `pending`.
- **Schema:** migration `2026_12_27_014_payment_simulation.sql` extends `appointments.payment_method` and
  `payments.method` ENUMs with `cod`,`card`, and adds `UNIQUE KEY uq_payments_appointment (appointment_id)` on
  `payments` (duplicate-payment guard; verified no existing duplicates before applying). Applied locally only.
- **Duplicate prevention:** booking duplicate-active guard (409), slot row lock + capacity error, unique payment key,
  and `createPaymentRecord()` pre-check (409 if a payment already exists for the appointment).
- **API exposure:** `GET /api/public/meta` now returns `payment_simulation` (bool), `payment_mode`, and
  `payment_methods` including cod/card/online/cash/pay_at_lab.
- **Production safety verified:** on a `APP_ENV=production PAYMENT_MODE=simulation` server without opt-in,
  `payment_simulation=false`, `payment_mode=disabled`, an online booking is rejected 422 (no paid simulation).
  With `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=true`, simulation becomes active as an explicit, auditable choice.
- **Disabling:** set `PAYMENT_MODE=disabled` (or remove it) in `.env` and reload PHP; card/online return to blocked
  and cash/pay_at_lab bookings stay pending. See `PAYMENT_SIMULATION_DOCUMENTATION.md`.

---

## 5. Existing Quality Tooling & Gaps

- **No PHP test framework** (no Composer/PHPUnit) and **no JS test framework** in this project (no Vitest/Jest/Playwright
  config; `package.json` has build/dev scripts only). `tests/` did not exist.
- **No automated regression suite** covering auth, catalogue, booking, admin CRUD, RBAC or payment flows prior to this task.
- **Prior documentation** at repo root: `QA_REPORT.md` (manual audit snapshot dated 2026-12-25) and other historical
  report files; these are not executable evidence.
- **Local QA tooling added:** dependency-free Node ESM API/QA scripts under `tests/qa/` using built-in `fetch`
  (Playwright 1.63.0 installed with `--no-save` in `node_modules/` for browser/responsive tests only; `node_modules`
  is gitignored).
- **Seed/demo data:** demo users share password `Demo@1234` (`superadmin@demo.avinya.test`, `labadmin@demo.avinya.test`,
  `reception1@demo.avinya.test`, `tech1@demo.avinya.test`, `collector1@demo.avinya.test`, `patient1@demo.avinya.test`,
  etc.); 61 tests, 2 time-slot groups, local DB has historical test bookings from earlier work.

---

## 6. Initial Issues & Risk Register (found during audit)

| ID | Area | Severity | Finding | Disposition |
|---|---|---|---|---|
| A-01 | Payments | High | Two separate hardcoded production checks for `online`; no config switch; simulation tied to `APP_ENV` only. | Fixed: central `PAYMENT_MODE` + `PaymentService` mode guard (simulation disabled in production unless explicit opt-in). |
| A-02 | Payments | High | `cod`/`card` methods not supported by DB enums or `Constants`; request requires all three methods simulate success. | Fixed: enums + constants + service helpers + migration (local). |
| A-03 | Data integrity | Medium | `payments.appointment_id` lacked a UNIQUE constraint; retry/race could create duplicate payment rows. | Fixed: unique key + service-level duplicate check. |
| A-04 | Admin UI | Medium | Payment method `<select>`s hardcoded to cash/pay_at_lab; admin cannot edit cod/card/online even when valid. | Fixed: options from `meta.payment_methods`. |
| A-05 | Copy/UX | Low | Inconsistent payment copy ("Simulated payment workflow" vs "Online payment is not available"). | Fixed: mode-aware truthful copy across booking/admin/invoice. |
| A-06 | Patient confirmation | Low | Booking confirmation redirects to appointment detail; payment simulation details (reference/notes) only visible in Invoice modal, not on appointment detail page. | Accepted; invoice modal shows reference + simulation note. Verified in browser test. |
| A-07 | Testing | High | No automated test suite / no repeatable evidence. | Addressed: `tests/qa/` scripts + execution evidence + documents. |
| A-08 | Security | Info | `vite.config.js` default SITE_URL points to a temporary cloudflared host; production build must set `SITE_URL`. Existing behaviour, documented as deployment note. | Noted (not a code change for QA). |
| A-09 | Frontend UX | Low | Admin Dashboard and several pages call `useApi('/public/meta')` on load; meta now also exposes payment mode, no sensitive data. | Accepted (public, non-sensitive). |
| A-10 | Knowledge | Low | Migrations are applied manually; schema.sql updated in sync and `schema_migrations` seeded. | Documented; migration 014 applied locally. |

Detailed functional/security/performance bugs discovered during Phase 3–8 testing are recorded in `BUG_REPORT.md`.

---

## 7. QA Strategy

1. **API-level end-to-end suite** (`tests/qa/*.mjs`, Node 20 built-in fetch, no external deps):
   - Auth: register/login/logout/me, duplicate email, weak password, wrong credentials, protected routes, token revocation/expiry, role escalation.
   - Public catalogue: home, categories, tests list/search/filter/sort/pagination/detail, packages, FAQs, time-slots availability, cart validate, track, contact.
   - Booking + payment simulation: all 3 methods (COD, Card, Pay Now) → `paid`, `SIM-` ref, invoice paid, admin sees payment; field validation; duplicate booking prevention; capacity; validation of disallowed methods outside simulation; production-safety guard test.
   - Patient: appointments list/detail/track/cancel, invoices, payments, reports, notifications, profile, family members.
   - Admin: dashboard, appointments lifecycle (status/reschedule/assign/cancel/receipt), samples assign/status, reports flow, payments update, tests/categories/packages/time-slots/faqs/CRM/contact/settings/users/audit-logs CRUD + RBAC denials for each staff role.
2. **Security checks** (`tests/qa/security.mjs`): SQLi probes on search/login/filters, reflected/stored XSS payloads (stored only in isolated created test records, then cleaned/deleted), authn/authz bypass (patient token on admin endpoints, staff cross-role), mass-assignment (e.g. `role_id`, `status`, `is_demo` in register/profile), IDOR on other patient's appointments/invoices/reports, file upload validation (non-PDF rejected), rate-limit responses, sensitive data exposure (password_hash/token_hash never returned), dependency audit.
3. **Browser E2E + responsive** (`tests/qa/browser-e2e.mjs` with Playwright Chromium):
   - Public pages, catalogue search/filter, test detail, add to cart, cart totals, register/login, booking flow with each payment method (COD, Card, Pay Now), confirmation, patient appointment/invoice/report pages, logout, patient→admin separation.
   - Admin journey: login, dashboard, appointments detail/status, samples, reports, payments edit, tests/categories/packages/time-slots/settings/faqs/CRM/contact/users/audit logs.
   - Responsive viewports 1920×1080, 1440×900, 1366×768, 768×1024, 390×844, 375×667: no horizontal overflow, visible primary controls, no console errors, no failed critical API calls.
4. **Metrics:** `Pass Rate = Passed / Executed × 100` (BLOCKED excluded from executed). Results recorded per test case in `QA_TEST_CASES.md` and summarised in `QA_EXECUTION_REPORT.md`.
5. **Constraints honoured:** local environment only; no gateway integration; no real money; no card data collected; simulation clearly labelled; no production deploy/push; existing business logic and UI preserved except payment-support changes and bug fixes.

---

## 8. Audit Conclusion

The application has a coherent layered structure and strong server-side foundations (central Router/DB/Auth/Validator,
transactions around booking, permission checks, audit logging, rate limits on login/register). The main QA risks were
the payment-method limitations and the absence of an executable test suite/evidence. Phase 2 changes close the payment
gap with a clearly-labelled, production-guarded simulation mode; the remaining phases exercise the full customer and
admin journeys and document every defect found.
