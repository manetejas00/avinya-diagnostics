# Avinya Diagnostics — Test Path Lab Appointment Tracking & Laboratory Management System

A production-oriented pathology laboratory platform for booking lab tests and health checkup packages, scheduling sample collection, tracking every appointment stage, publishing reports, and managing laboratory operations.

> **Note:** The original repository was a doctor-appointment application (upstream [Doctor-Appointment](https://github.com/Ujjalzaman/Doctor-Appointment) by Ujjalzaman, MIT License — see `LICENSE`). It has been completely rebuilt around pathology laboratory workflows: Core PHP REST API, React + Vite frontend, and MySQL. Doctor consultation, profiles, schedules, prescriptions and related data/code were removed.

## Public links

- **GitHub repository:** https://github.com/manetejas00/avinya-diagnostics
- **Live preview (temporary):** https://ethernet-guests-geographic-montreal.trycloudflare.com — currently served through a Cloudflare quick tunnel from the local dev environment. It works only while that machine, its local PHP/Vite servers and the tunnel process are running; it uses the fictional demo accounts listed below. A permanent Hostinger staging URL will replace this link once the staging database and subdomain are provisioned.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite 5, React Router 6, Axios, Recharts, Lucide icons, react-hot-toast |
| Backend | Core PHP 8.2+ (no framework, no Composer required), PDO with prepared statements |
| Database | MySQL 8 (InnoDB, utf8mb4), SQL schema + seeders |
| Auth | Opaque bearer tokens (SHA-256 hashed in DB), `password_hash()` / `password_verify()` |
| Hosting target | Hostinger shared hosting (Apache, static React build, PHP API, MySQL) |

No Docker, Redis, Node server process, or VPS is required in production. React is compiled to static assets; PHP handles APIs.

## Features

- **Public website:** Home, About Us, Our Services, Individual Lab Tests (search/filter/pagination), Test Packages + details, Book Appointment, Home Sample Collection, Appointment Tracking, Contact Us (working form), FAQs, Login, Patient Registration.
- **Patient dashboard:** profile management, family members, booking wizard (tests/packages → date/time slot/collection method → payment/review), booking history, live appointment tracker, sample status, reports (PDF download), invoices (printable), notifications.
- **Appointment booking & tracking:** unique `TPL-YYYY-000001` references, per-booking slot/daily capacity enforcement and blocked-date handling, duplicate-booking prevention, 11 appointment statuses with visual progress tracker, 10-stage forward flow and status history.
- **Laboratory admin dashboard:** live MySQL statistics, charts (daily/weekly/monthly bookings, popular tests, status distribution, revenue overview), role-scoped dashboard for collection staff.
- **Appointment management:** search/filter, manual booking (existing or new patient), edit/reschedule, cancel, assign collection staff, update status, printable receipt, CSV export.
- **Test management:** tests, categories, packages, prices, sample types, preparation instructions, turnaround time, home collection flag, active/inactive.
- **Sample collection management:** assignment, collection schedule, six collection statuses, sample reference (`SMP-YYYY-000001`), sample tracking history, laboratory sample processing statuses.
- **Report management:** PDF upload (validated MIME/size), version history, verify → publish → deliver workflow, secure authenticated downloads.
- **Payment & invoice management:** configurable payment modes (no live gateway). `PAYMENT_MODE=disabled` (default/production-safe): Card/Pay Now are unavailable, COD/Pay-at-lab/cash bookings stay pending until recorded by staff. `PAYMENT_MODE=simulation` (QA only, blocked in production unless explicitly allowed): **COD, Card and Pay Now/Online** are simulated as successful — appointment/payment marked `paid` with a `SIM-...` reference and a clear "SIMULATED ... QA only" note. No card details collected, no gateway redirect, no real money moves. Invoice records are printable; statuses pending/paid/refunded.
- **CRM:** lead pipeline (`new` → `contacted` → `follow_up` → `qualified` → `appointment_booked` → `converted` / `lost`), website contact form auto-creates leads, lead assignment & priority, follow-up scheduling and tasks, interaction logging (call/email/SMS/meeting/note), conversion to patient records, appointment linking, CRM dashboard (conversion rate, pipeline value, sources, overdue follow-ups, monthly leads).
- **Test centers & role scoping:** multiple test centers are managed by the Admin/Super Admin. Each appointment belongs to one test center; Test Center accounts only see and manage appointments (and exports) for their own center, while Admin and Super Admin see every center. Attempts to open or change another center's appointment return `404`/are prevented. Test Center accounts can create appointments only for their own center and cannot move appointments between centers.
- **RBAC:** **User (patient)** — books test appointments and views own records; **CRM** — CRM leads, front-desk bookings, patients, payments and contact enquiries; **Admin** — manages all laboratory data, test centers, staff, appointments, reports, settings and sees all entries + audit logs; **Test Center** — manages appointments for its own center only (no logs); **Super Admin** — everything everywhere including all entries and logs; plus operational roles **Lab Technician** and **Sample Collection Staff** for sample/report workflow. Audit logs (`audit.view`) are granted only to Admin and Super Admin. Enforced in PHP controllers/services (not only in UI).
- **Security:** hashed passwords, hashed bearer tokens, rate limiting (login, tracking, contact, booking, registration), CSRF not applicable for header-token auth, PDO prepared statements, upload validation, private report storage, audit logs, role checks, generic production errors.

## Project structure

```
avinya-diagnostics/
├── backend/                    # Core PHP REST API (deployed to public_html/api)
│   ├── index.php               # Front controller
│   ├── router.php              # Router for PHP built-in dev server
│   ├── .htaccess               # Apache rewrite + sensitive path protection
│   ├── config/                 # bootstrap, env loader, config
│   ├── controllers/            # HTTP controllers
│   ├── services/               # Business logic
│   ├── helpers/                # Request/Response/Auth/Validator/Upload/RateLimiter/etc.
│   ├── routes/                 # Router + API route table
│   ├── database/               # PDO wrapper
│   ├── resources/demo/         # Dummy report PDF template
│   ├── scripts/                # generate_demo_pdfs.php
│   ├── storage/                # Private report storage (dev; outside webroot on Hostinger)
│   └── logs/
├── src/                        # React + Vite frontend
│   ├── pages/public|patient|admin/
│   ├── components/common/, components/crm/
│   ├── layouts/
│   ├── context/ hooks/ lib/
│   └── styles/
├── public/                     # Static assets: favicon.png, robots.txt, brand/avinya-logo-*.png, images/diagnostics/*.jpg
├── database/
│   ├── schema.sql              # MySQL schema (includes CRM tables)
│   ├── seeders.sql             # Fictional development/QA data (incl. 12 demo CRM leads, 25 activities)
│   └── migrations/             # Incremental migrations for existing DBs (CRM schema + demo data)
├── deploy/
│   ├── build-hostinger.sh      # Builds hostinger-release/ package
│   └── hostinger-public-htaccess
├── docs/                       # Brand & agent-system documentation (preserved)
├── index.html, vite.config.js, package.json, .env.example
├── PROJECT_AUDIT.md
├── API_DOCUMENTATION.md
├── HOSTINGER_DEPLOYMENT.md
└── QA_REPORT.md
```

## Local setup

### Prerequisites

- PHP 8.2+ with `pdo_mysql`, `fileinfo`, `json`, `mbstring`
- MySQL 8.x
- Node.js 18+ and npm
- No Composer required

### 1. Database

```bash
mysql -u root -p -e "CREATE DATABASE avinya_diagnostics CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p avinya_diagnostics < database/schema.sql
mysql -u root -p avinya_diagnostics < database/seeders.sql
```

For an existing database that already has the base schema (without CRM tables), apply the migrations instead of re-importing:

```bash
mysql -u root -p avinya_diagnostics < database/migrations/2026_12_25_001_crm_schema.sql
# optional: fictional CRM demo leads / follow-ups (only when crm_leads is empty)
mysql -u root -p avinya_diagnostics < database/migrations/2026_12_25_002_crm_demo_data.sql
```

### 2. Environment

```bash
cp .env.example .env
# edit DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASS
```

For local development the defaults match `127.0.0.1` / root / empty password on a typical Homebrew MySQL install.

### 3. Generate dummy PDF files for seeded reports

```bash
php backend/scripts/generate_demo_pdfs.php
```

This writes the demo PDF template and dummy report files into `backend/storage/reports/` (fictional data only).

### 4. Install frontend dependencies

```bash
npm install
```

### 5. Run both servers (two terminals)

```bash
# Terminal 1 — PHP API on http://127.0.0.1:8000
npm run api

# Terminal 2 — Vite frontend on http://127.0.0.1:5173
npm run dev
```

Open `http://127.0.0.1:5173`. Vite proxies `/api` to the PHP server, so the same-origin `/api` base URL works in development and production.

### Development demo accounts

All records and accounts below are **fictional and for development/QA only**. Do not publish these credentials on a public production site.

| Role | Email | Password |
|---|---|---|
| Super Admin | `superadmin@demo.avinya.test` | `Demo@1234` |
| Lab Admin | `labadmin@demo.avinya.test` | `Demo@1234` |
| CRM / Front Desk (x2) | `reception1@demo.avinya.test`, `reception2@demo.avinya.test` | `Demo@1234` |
| Lab Technician (x3) | `tech1@demo.avinya.test` … `tech3@demo.avinya.test` | `Demo@1234` |
| Sample Collection Staff (x5) | `collector1@demo.avinya.test` … `collector5@demo.avinya.test` | `Demo@1234` |
| Patient / User (x20) | `patient1@demo.avinya.test` … `patient20@demo.avinya.test` | `Demo@1234` |

Seeded data includes categories, tests, packages, time slots, staff/patient accounts, appointments with status history, sample collections, reports, invoices, payments, and CRM demo records. See `database/seeders.sql` for the current seeded set.

## Production build

```bash
npm run build                 # outputs static assets to dist/
bash deploy/build-hostinger.sh   # assembles hostinger-release/ (dist + PHP API)
```

Hostinger staging deploy: `deploy/deploy-hostinger-staging.sh` uploads the release to a staging subdomain over SSH, creates the remote `.env` once, imports schema + fictional demo data on an empty DB, smoke-tests the deployment and rolls back `public_html` on failure. Pushes to `main` auto-deploy staging through `.github/workflows/deploy-staging.yml` when repository variable `STAGING_ENABLED=true` and the documented secrets are set. See [`HOSTINGER_DEPLOYMENT.md`](./HOSTINGER_DEPLOYMENT.md) §14 for the full Hostinger staging + GitHub Actions setup.

## Branding & logo notes

- Brand: **Avinya Diagnostics** — slogan **Precision in Every Diagnosis.**
- Confirmed contacts only: **+91 88888 87536**, Instagram **@avinya.diagnostics**, Facebook **Avinya Diagnostics**.
- **Logo:** The official Avinya Diagnostics logo supplied by the company is stored in `public/brand/`:
  - `avinya-logo-transparent.png` — used in the header, patient portal, footer, admin sidebar, login/register pages, invoice modal and printed invoices/receipts
  - `avinya-logo-512.png` — opaque web-sized version
  - `docs/brand/avinya-logo-original.png` — original 2048×2048 file preserved for reference
  - `public/favicon.png` — favicon generated from the logo
  - The repository originally contained only the upstream *DoctorOnCall* logo, which was removed with the doctor content; no replacement was fabricated. The Avinya Care Foundation logo is not used.
- **Illustrative sample-collection imagery:** three frames cropped from the supplied Diagnostics storyboard (`docs/brand/avinya-diagnostics-storyboard.jpg`) into `public/images/diagnostics/sample-collection-prep.jpg`, `sample-collection-draw.jpg` and `sample-collection-tube.jpg` (966×543 each). Used on the home hero, home-collection section, home-collection page and About page. Every image carries an **“Illustrative visual”** tag and caption clarifying that it is not a photograph of an actual Avinya Diagnostics facility.
- **Brand palette (from the logo):** orange `#f26b0f`, blue `#0b4ea2`, green `#3a9d32`, navy `#0b1c3f`, with warm off-white surfaces. These drive the CSS design tokens, page gradients, buttons, badges, charts and print templates.
- Laboratory address/email are intentionally blank until confirmed by the business; admins can configure them in **Settings & Slots**, and blank values are hidden publicly.

## QA, testing & payment simulation (local)

```bash
# Full API/DB/security/performance suite (requires PHP API + MySQL running locally)
node tests/qa/run-all.mjs

# Browser end-to-end suite (Playwright + Chromium; requires Vite + PHP API running)
QA_RUN_ID=LOCALBRW node tests/qa/browser-e2e.mjs

# Frontend production build
npm run build
```

- QA scripts: `tests/qa/` (dependency-free Node ESM API suites + Playwright browser E2E). Raw run outputs are written to `tests/qa/results/` and `tests/qa/artifacts/` (gitignored).
- Payment simulation: set `PAYMENT_MODE=simulation` in `.env` for local/QA. COD, Card and Pay Now/Online are recorded as **PAID** with a `SIM-...` reference and a `SIMULATED ... QA only` note — no gateway, no card capture, no real money. Default is `disabled`; production ignores simulation unless `PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=true` is explicitly set.
- See [`PAYMENT_SIMULATION_DOCUMENTATION.md`](./PAYMENT_SIMULATION_DOCUMENTATION.md), [`QA_EXECUTION_REPORT.md`](./QA_EXECUTION_REPORT.md), [`QA_TEST_CASES.md`](./QA_TEST_CASES.md), [`BUG_REPORT.md`](./BUG_REPORT.md), [`PRODUCTION_READINESS_REPORT.md`](./PRODUCTION_READINESS_REPORT.md), and [`DOCUMENTATION_AUDIT_REPORT.md`](./DOCUMENTATION_AUDIT_REPORT.md).

## Documentation index

- [`PROJECT_AUDIT.md`](./PROJECT_AUDIT.md) — audit of the original doctor project and transformation decisions
- [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md) — REST API reference and business rules
- [`HOSTINGER_DEPLOYMENT.md`](./HOSTINGER_DEPLOYMENT.md) — Hostinger shared hosting guide
- [`QA_REPORT.md`](./QA_REPORT.md) — testing evidence, fixes and known limitations
- [`QA_AUDIT_REPORT.md`](./QA_AUDIT_REPORT.md) — end-to-end QA audit (phase 1)
- [`PAYMENT_SIMULATION_DOCUMENTATION.md`](./PAYMENT_SIMULATION_DOCUMENTATION.md) — payment simulation design, config, and disable/rollback
- [`QA_EXECUTION_REPORT.md`](./QA_EXECUTION_REPORT.md) — executed QA evidence and metrics
- [`PRODUCTION_READINESS_REPORT.md`](./PRODUCTION_READINESS_REPORT.md) — release readiness and residual risks

## License & attribution

MIT License — see [`LICENSE`](./LICENSE). The project retains attribution to the upstream Doctor-Appointment project (Ujjalzaman) as required by the MIT license; the application logic, data model and UI have been rebuilt for pathology laboratory workflows.

---

## Update — 25 December 2026: pricing management, single-lab home collection, cart & hero

> The sections above describe the earlier multi-centre build. The following changes supersede them.

- **Single laboratory:** the `test_centers` table/columns, `test_center` role, `centers.*` permissions, centre picker and `/admin/test-centers` page were removed. Historic centre rows are archived in `database/archive/2026-12-25_test_centers_backup.sql`. Existing appointments were preserved.
- **Test pricing management:** every test now carries Net Amount, Standard Amount, Markup % (default 50), Selling Amount (stored in `tests.price`), Discount %, Profit and Margin. A single `PricingService` calculates and validates everything server-side (minimum 20% gross margin on save/publish). Admin UI: live pricing calculator in the test form, dedicated **Pricing** report page with filters and bulk markup updates, and a test backend script (`php backend/scripts/qa_pricing_test.php`).
- **Real price list import:** `database/data/suburban_price_list_2023.csv` (60 priced rows transcribed from the supplied Suburban Diagnostics sheet; row 56 CB234 Vitamin B12 is blank on the sheet and excluded) → migration `2026_12_25_007_price_list_import.sql`. Category/sample type/turnaround are derived and editable. The 10 original demo tests remain, flagged "Pricing incomplete" until a Net Amount is entered.
- **Home sample collection:** structured address (flat, building, street, area, city, state, PIN with 6-digit validation), alternate contact, optional browser geolocation, collection-fee snapshot, blocked dates/holidays, new statuses `Collector On The Way` and `Collector Arrived`, collector self-service status updates for own bookings, sample handover notes, dedicated admin **Home Collections** and **Sample Collectors** pages, and laboratory hours / report contact settings.
- **Cart:** persistent cart (localStorage) with header count, `/cart` review page showing selling price, struck standard price and discount %, then the `/book` wizard. Server re-validates prices via `POST /api/public/cart/validate`.
- **Homepage hero:** redesigned (`src/styles/hero.css`, `HomePage.jsx`) with "Quality Diagnostics. Right at Your Doorstep.", "Book a Test" → `/book`, "Explore Tests" → `/tests`, "Convenient Home Sample Collection" indicator and a dedicated hero image (`public/images/hero/home-sample-collection-hero.jpg`, a new crop of the approved storyboard). CSS-only animations respect `prefers-reduced-motion`.
- **Migrations:** `database/migrations/2026_12_25_004…007_*.sql`; tracked in a new `schema_migrations` table. `schema.sql`/`seeders.sql` updated to the final state. `deploy/deploy-hostinger-staging.sh` now applies pending migrations through the runner (fresh installs import schema+seeders then apply pending data migrations such as the price list).
- **Tests & QA:** `backend/scripts/qa_pricing_test.php` (formula checks) + `agent-browser` E2E flows. See `QA_REPORT.md`, `HERO_SECTION_QA_REPORT.md`, `IMPLEMENTATION_REPORT.md`.
