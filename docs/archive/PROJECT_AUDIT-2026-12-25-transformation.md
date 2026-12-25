# PROJECT AUDIT — Avinya Diagnostics (Test Path Lab Transformation)

**Audit date:** 25 December 2026  
**Repository:** `avinya-diagnostics` (branch `main`)  
**Checkpoint branch:** `checkpoint/doctor-app-pre-lab-transform` (preserves the original doctor-app state including uncommitted brand edits)

---

## 1. Existing project architecture (before transformation)

| Layer | Original implementation |
|---|---|
| Frontend | React 18 Create React App (`react-scripts`), Redux Toolkit + RTK Query, Ant Design 5, Bootstrap 5, react-router-dom v6 |
| Backend | Node.js + Express + TypeScript (`api/`), Prisma ORM, Zod validation, JWT auth, Cloudinary uploads, Nodemailer |
| Database | PostgreSQL (Supabase-oriented) — models: Auth, UserVerfication, ForgotPassword, Patient, Doctor, Appointments, Payment, Reviews, Prescription, Medicine, Favourites, DoctorTimeSlot, ScheduleDay, Blogs |
| Deployment | Docker + docker-compose, Vercel config (`.vercel`), Node server expected to run continuously |
| Branding | Parts of the UI had Avinya Diagnostics text/brand fixes, but the main `src/images/logo.png` was still the upstream **DoctorOnCall** logo and doctor imagery/assets remained |
| Repo state | `main` had brand-compliance edits already committed; a previous session had generated audit/migration docs (Laravel-targeted) and uncommitted edits in `About.css`/`About.jsx` plus `.gitignore` |

Key observations from inspecting the source (`src/components/**`, `api/src/app/modules/**`, `api/prisma/schema.prisma`):

- The application was fundamentally a **doctor consultation appointment** product: doctor search/profiles, specializations, clinic details, fees, availability/time slots per doctor, booking flow by doctor, prescriptions, medicines, reviews, favourites, patient/doctor dashboards, admin doctor/specialty/review/transaction screens, doctor blogs.
- The only non-doctor pieces reusable in concept were: authentication patterns, appointment tracking UI concept, invoice/payment concept, admin data-table patterns, responsive layout shell.
- There was **no pathology/laboratory domain model** at all: no lab tests, categories, packages, sample types, sample collection, lab processing statuses, report files, or laboratory settings.

### Logo and branding asset finding

- The only logo file present in the repository (`src/images/logo.png`, also `public/favicon.ico`) was the **DoctorOnCall – Health Solution** logo (360×108), not Avinya Diagnostics.
- No approved Avinya Diagnostics logo exists in this workspace. Avinya Care Foundation logos exist in a sibling project, but brand governance explicitly forbids using the Foundation's logo for Avinya Diagnostics.
- Decision at audit time: remove all doctor/upstream brand assets and do not fabricate a logo.
- **Update (post-audit):** the company supplied the official Avinya Diagnostics logo (orange sun/people, blue figures, green health shield, navy wordmark). It is now integrated at `public/brand/avinya-logo-transparent.png` (plus opaque 512px and generated favicon; original preserved at `docs/brand/avinya-logo-original.png`) and used in the header, footer, admin sidebar, auth pages, invoices and receipts. The site palette was updated to the logo colors: orange `#f26b0f`, blue `#0b4ea2`, green `#3a9d32`, navy `#0b1c3f` with warm off-white surfaces. The Avinya Care Foundation logo was not used.

---

## 2. Features that can be reused

Only concepts/patterns, not doctor business code:

| Original concept | Reuse decision |
|---|---|
| React app shell, routing, forms, toasts | Reused conceptually, rewritten on **Vite** with clean new components and CSS design system (CRA + Redux + AntD/Bootstrap removed) |
| Appointment booking + tracking timeline concept | Rebuilt specifically for pathology workflows (tests/packages, time slots with capacity, collection method, 11 lab statuses) |
| Patient/doctor/admin role separation | Rebuilt as 6-role RBAC (Super Admin, Lab Admin, Receptionist, Lab Technician, Collection Staff, Patient) enforced in PHP |
| Invoice/payment concept | Rebuilt as MySQL invoices/payments with simulated Cash/Online/Pay at Lab workflow |
| Email templates / Cloudinary uploads | Not reused: replaced by private local PDF report storage + in-app notifications |
| Brand text and confirmed contacts | Reused only the approved facts: name, slogan, phone, Instagram, Facebook |

Everything else was rewritten from scratch to match the required stack: **Core PHP 8.2+ REST API + React + Vite + MySQL (PDO)**.

## 3. Features that must be modified

- All navigation, public pages and dashboards → replaced with laboratory-specific pages (Home, About, Services, Individual Tests, Packages, Home Collection, Book Appointment, Tracking, Contact, FAQs, auth).
- Appointment entity → rebuilt as `appointments` + `appointment_tests` + `appointment_status_history` + `sample_collections` + `sample_tracking` + `laboratory_samples` + `reports` + `report_files` + `payments` + `invoices`.
- Booking flow → rebuilt: select tests/packages, date + available slot (live capacity), collection method (lab visit/home collection + address), payment method, confirmation, unique `TPL-YYYY-000001` reference, duplicate/capacity prevention.
- Tracking → rebuilt with 11 statuses, forward-only progress tracker, history timestamps, expected report availability, sample status, public tracking by appointment ID + registered mobile (rate-limited) or authenticated patient view.
- Roles/permissions → rebuilt in MySQL (`roles`, `permissions`, `role_permissions`) and enforced server-side.
- Frontend build → CRA replaced with Vite; production output is static files (`dist/`) compatible with Apache shared hosting.

## 4. Doctor-specific features removed

Removed code/assets/data for:

- Doctor appointment booking, doctor listing/search, doctor profiles, availability, schedules, specializations, consultation fees, reviews, favourites, blogs.
- Doctor dashboard, patients, prescriptions, medicines, treatment, invoices-as-doctor, change password doctor views.
- Patient-facing doctor booking (`DoctorBooking`, `BookingCheckout`, `SelectDoctor`, `SelectApppointment`) and doctor tracking.
- Admin doctor management, specialties, reviews, transactions, doctors dashboard widgets.
- Doctor/medical imagery: doctor photos, chair, dental/speciality icons, doctor SVGs, hero doctor backgrounds.
- Old server: Node/Express/TypeScript API, Prisma schema/migrations, PostgreSQL models, Docker files, Vercel config, legacy CRA public files (`_redirects`, old `favicon.ico`, old `manifest.json`, `index.html`).
- Old audit/migration docs that targeted a Laravel migration were replaced by this current audit and documentation.

> The original uncommitted work and all historical commits are preserved on git history / the checkpoint branch; no git history was deleted.

## 5. Database changes required (PostgreSQL/Prisma → MySQL)

New MySQL 8 schema (`database/schema.sql`, InnoDB, utf8mb4, foreign keys, indexes):

| Area | Tables |
|---|---|
| Access control | `roles`, `permissions`, `role_permissions`, `users`, `auth_tokens` |
| Test centers (added post-audit) | `test_centers` (`users.test_center_id`, `appointments.test_center_id`) |
| Patients & staff | `patients`, `patient_family_members`, `collection_staff` |
| Catalogue | `test_categories`, `tests`, `test_packages`, `test_package_items`, `time_slots`, `laboratory_settings`, `faqs` |
| Appointments | `appointments`, `appointment_tests`, `appointment_status_history`, `appointment_sequences` |
| Samples | `sample_collections`, `sample_tracking`, `laboratory_samples` |
| Reports | `reports`, `report_files` |
| Billing | `invoices`, `payments` |
| CRM (added post-audit as part of the lab platform) | `crm_leads`, `crm_activities`, `crm_lead_sequences` |
| Platform | `notifications`, `contact_messages`, `audit_logs`, `rate_limits` |

Key changes vs old doctor models:

- Removed `Doctor`, `DoctorTimeSlot`, `ScheduleDay`, `Prescription`, `Medicine`, `Reviews`, `Favourites`, `Blogs`.
- Added lab catalogue, sample collection & lab sample workflows, report files with private storage and version history, invoices, permissions, audit logs, rate limits, sequences.
- CRM extension: `crm_leads` (pipeline statuses, source, priority, assignment, test/package interest, estimated value, patient/appointment/contact-message links, follow-up dates, soft delete), `crm_activities` (calls, emails, SMS, meetings, follow-ups, notes, system status changes with due/completed timestamps, outcome, assignee), `crm_lead_sequences` (`LEAD-YYYY-000001`); `crm.view` / `crm.manage` permissions granted to Super Admin, Admin and CRM; website contact submissions auto-create a `website` lead; migrations in `database/migrations/`.
- Multi-center & role model: `test_centers` (name, unique code, city, address, phone, email, active/inactive, soft delete) with `users.test_center_id` (Test Center accounts) and required `appointments.test_center_id`; `crm` role replaces the old receptionist; `test_center` role is restricted in PHP to its own center for appointment list/export/detail/create/update/status/assign/cancel (other-center records return `404`); Admin & Super Admin see all centers; `audit.view` granted only to Admin and Super Admin; `centers.view`/`centers.manage` permissions added; migration `2026_12_25_003_roles_test_centers.sql`.
- Soft deletion (`deleted_at`) on users, patients, family members, collection staff, tests, categories, packages, appointments.
- Unique constraints: `users.email`, `appointments.appointment_ref`, `sample_collections.sample_ref`, `reports.report_number`, `invoices.invoice_number`, `tests.code`, category/package slugs.
- Transactions around booking, status transitions, assignment, sample updates, report actions, payments, user creation, registration.
- Seed data (`database/seeders.sql`): fictional 20 patients, 10 tests, 5 categories, 5 packages, 6 slots, 3 test centers (North/Central/South), 30 appointments (10 per center) with histories, 5 collection staff, 3 lab technicians, 2 CRM users, 3 Test Center admins, demo admin/super admin accounts, 15 report records (12 with files), 30 invoices/payments, sample tracking, FAQs, contact messages, CRM demo leads, audit entries.

## 6. Security issues identified in the old project & how they are addressed

| Issue / risk in old project | New implementation |
|---|---|
| Prisma/Node backend incompatible with Hostinger shared hosting | Core PHP 8.2+ with PDO; no Node runtime required in production |
| JWT secret in env, token handling in browser localStorage with no revocation | Opaque 64-hex bearer tokens, SHA-256 hashed at rest in `auth_tokens`, expiry, revocation on logout/password change/deactivation, last-used tracking |
| Role checks partly in UI; demo admin guard only | Permissions loaded from DB per role; every admin endpoint calls `Auth::requirePermission()`/`requireAnyPermission()`/`requireRole()`; ownership checks for patient resources; collection staff restricted to their own assignments |
| No rate limiting on auth/public endpoints | DB-backed rate limiter: login 5/15 min per IP+email, registration 10/10 min, public tracking 30/5 min per IP, contact 5/10 min, booking 15/10 min per user |
| File uploads to third-party Cloudinary; no local report security | PDF-only uploads validated by extension, `finfo` MIME and size (max 5 MB), random filenames, stored in private storage outside web root on Hostinger, served only through authenticated download endpoints with ownership/publication checks |
| No audit trail | `audit_logs` for auth, appointments, statuses, assignment, samples, reports, payments, users, settings, FAQs, contact status, exports |
| SQL injection potential in raw queries | All DB access via PDO prepared statements; no string interpolation of user input |
| XSS in React views | React escapes output by default; no `dangerouslySetInnerHTML`; server responses JSON |
| Plaintext/weak password handling | `password_hash(PASSWORD_BCRYPT)` / `password_verify()`, minimum 8 characters |
| CSRF | Header-based bearer tokens (not cookies) mean ambient CSRF does not apply; no cookie auth is used |
| Error leakage | Production `APP_DEBUG=false` returns generic errors; detailed errors only in dev + logged to `backend/logs/` |
| Inactive/deleted users retaining access | Status + `deleted_at` checked on every token resolution; tokens revoked on deactivate/delete/password reset |

## 7. Hostinger compatibility issues in the old project

- Node.js/Express API required a long-running Node process → not suitable for Hostinger shared hosting → replaced with PHP.
- PostgreSQL/Supabase + Prisma engine binaries → Hostinger shared hosting provides MySQL → replaced with MySQL + PDO.
- Prisma/binary engine and Cloudinary external dependency → removed.
- CRA build + Vercel rewrite config (`_redirects`, `.vercel`) → replaced with Vite static `dist/` + Apache `.htaccess` SPA/API rewrites.
- Uploads needed private storage outside web root → new config supports `STORAGE_PATH` (and auto-defaults to `<account>/storage` when deployed at `<account>/public_html/api`).
- Environment config is loaded from explicit `APP_ENV_FILE`, then two levels above the API folder (`/home/user/.env` on Hostinger), then one level above, then `backend/.env`.

## 8. Recommended implementation structure (adopted)

```
backend/            Core PHP API (config, controllers, services, helpers, routes, database, scripts, storage, logs)
database/           schema.sql, seeders.sql
src/                React + Vite frontend (pages/public, pages/patient, pages/admin, layouts, components/common, context, hooks, lib, styles)
public/             favicon.png, robots.txt, brand/avinya-logo-*.png (official logo assets)
deploy/             Hostinger release build script + public_html .htaccess
docs/               Existing brand & agent-system documentation (preserved)
```

Production target layout generated by `deploy/build-hostinger.sh`:

```
public_html/
├── index.html
├── assets/          # compiled React CSS/JS chunks
├── favicon.png, robots.txt, brand/   # official logo assets (avinya-logo-*.png)
├── .htaccess        # SPA fallback + /api passthrough
└── api/             # Core PHP API + its own .htaccess
storage/             # private report storage (outside public_html)
.env                 # DB credentials & app config (outside public_html)
```

## 9. Verification of old-content removal

- `src/` contains only the new React app (59 files); no doctor components, images, Redux or CRA files remain.
- `api/` (Node/Prisma) removed; Docker/Vercel files removed; old public CRA files removed.
- `git status` shows the tracked doctor files as deleted; new files are untracked until the transformation commit. Git history is intact (`checkpoint/doctor-app-pre-lab-transform` preserves the previous state).
- A fresh production build compiles only the new application (`dist/`), verified in `QA_REPORT.md`.
