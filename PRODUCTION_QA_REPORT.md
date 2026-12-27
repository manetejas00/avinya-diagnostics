# Production QA Report — Avinya Diagnostics

> **Update (2026-12-27):** Additional local end-to-end QA and payment-simulation validation was executed after this report. Current release evidence is in `QA_EXECUTION_REPORT.md`, `QA_TEST_CASES.md`, `BUG_REPORT.md`, and `PRODUCTION_READINESS_REPORT.md`. Keep `PAYMENT_MODE=disabled` in production (simulation is QA-only and production-guarded).


**Date:** Sat Dec 26 2026
**Target URL:** https://diagnostics.avinyacarefoundation.org
**Status:** Website deployed; limited production smoke checks passed. Full transactional QA and operational readiness remain pending.

## Current live status — 27 Dec 2026

- **Home collection restored + booking flow verified (27 Dec 2026):** The live booking page showed “Home sample collection is currently unavailable.” because the live `laboratory_settings` table had no `home_collection_enabled` row and `SettingsService::publicSettings()/adminSettings()` treated a missing row as disabled. Fixed the service to default missing/blank to enabled (explicit `0` still disables; verified missing→true, 0→false, 1→true locally), inserted `home_collection_enabled=1`, `home_collection_charge=0`, `daily_capacity=40` into the live DB, and seeded the six default home-collection time slots (08:00–12:00, 17:00–19:00; editable in Admin → Settings → Time slots) since live booking could not complete with zero slots. Fixed the booking/invoice discount math (previously `round2` referenced `Number.EPSITION` → NaN; and subtotal was the selling sum so `Total = subtotal − discount` double-discounted): now Subtotal = sum(standard amount, fallback price), Discount = standard − price, Total = Subtotal − Discount = sum(selling prices) = payable amount; invoice line amounts use the standard amount so Subtotal/Discount/Tax/Total add up; corrected inverted “Home sample collection is available.” copy in BookAppointmentPage/HomeCollectionPage and added a no-slots notice. Verified: local E2E API 14/14 checks (login, meta enabled, 6 slots, home-collection booking, invoice math, cancel), local browser UI flow (login → add 2 tests → /book steps 1–3 → confirm → appointment + invoice modal), live API `/api/public/meta` returns `home_collection_enabled: true`, live `/api/public/time-slots` returns 6 slots, live bundle `index-DmhIZjAK.js` verified. Rebuilt and redeployed index.html, new bundle and API tree; browser check of live `/book` (signed-in patient) showed no unavailable warning, enabled Home sample collection radio, 6 slots and correct Subtotal ₹1,470.00 / Discount −₹654.15 (44.5%) / Total ₹815.85; console errors = 0.
- **Mobile navigation update:** Replaced the long page-pushing list with a two-column scrollable overlay, distinct Menu/Close controls, clear active state, quick Cart/Call access and wrapped account actions. Preserved all nine routes and original logo. `PublicLayout.jsx` now closes on Escape, outside pointer and focus departure; route navigation focuses the main region and resize restores visible focus. A read-only accessibility reviewer found no remaining CRITICAL/HIGH issue after correction. Local production-preview Playwright passed at 320×568, 375×667, 667×320, 768, 1024, 1279 and 1280px: no overflow, menu button and logo fit, nine links, scrollable short-view menu, keyboard and route closing, and desktop transition. OpenCode Browser captured the deployed open mobile menu at 557 CSS px without console errors. Live HTML references the new hashed JS/CSS (both HTTP 200), API health and Foundation home remain HTTP 200. A separate headless live sweep encountered Hostinger's browser challenge and is **not** counted as a live 320px pass; the 320px evidence is from the identical local release build.
- **Lab Visit removal:** Lab Visit is no longer a valid collection method. Booking UIs (public BookAppointmentPage, admin AdminAppointmentNewPage, admin reschedule select) default to and offer only Home sample collection; backend collection_method validation is restricted to `home_collection`; Constants label map, schema enum and seeders were cleaned; the live DB column was altered (ENUM('home_collection')) and no `lab_visit` rows remain. Copy strings that mentioned a lab visit option were updated.
- **Booking summary discount:** Step 3 review now shows Subtotal, Discount (amount and %) and Total calculated from cart items (per item: discount = discount_amount when the item has a discount, otherwise max(0, standard_amount - price)). The backend invoice INSERT was rewritten to compute subtotal, discount and total from appointment items (it was previously malformed and hardcoded discount 0), so invoice Subtotal/Discount/Total rows show the discount.
- **Blank-page hotfix (27 Dec 2026):** A regression from the scroll-position persistence edit called `useEffect` at module top level in `src/main.jsx`, crashing React on mount (blank homepage). Replaced with a proper `ScrollRestoration` component inside `BrowserRouter`; rebuilt (`index-BNXGo5YV.js`), redeployed index.html + new vendor chunks, removed stale assets. Verified in the live browser: homepage and public routes render, `/book` redirects to `/login` as designed (RequireAuth), console errors = 0.
- **Image audit:** Inventoried every `<img>` in the React sources; all static srcs resolve in `public/`; no empty `alt` remains; intrinsic `width`/`height` corrected to match the real assets (IllustrativeImage images are 966x543, logo PNGs are 512x512, hero image is 1145x827, invoice/receipt logos declare 512x512). `BrandLogo.jsx`, `IllustrativeImage.jsx`, `InvoiceModal.jsx` and `AdminAppointmentDetailPage.jsx` updated; rebuilt with `SITE_URL` and redeployed; live page verified image attributes (hero 1145x827, prep/tube 966x543, logos 512x512 with alt text). Stale hashed JS/CSS files were removed from the live assets directory.
- **Payment correction:** No gateway or real online checkout is connected. The former `online` booking method was a development simulation that marked payments `paid` without collecting money (`backend/services/AppointmentService.php`). It has been removed from patient and staff booking choices, and production API validation now rejects `online` both for booking and staff payment updates with HTTP 422. The live frontend bundle no longer contains “Online Payment (simulated)” and explicitly says no payment is collected on this website. The permitted choices are cash / pay at lab, recorded as pending until authorized staff confirms receipt. PHP lint and direct production-environment service guard checks passed; no payment or appointment records were created. Full authenticated booking/payment E2E testing remains blocked by unconfirmed slots and lack of provisioned accounts.
- The actual React + Core PHP application is live at `https://diagnostics.avinyacarefoundation.org/` in the isolated `/home/u382139760/domains/avinyacarefoundation.org/public_html/diagnostics` directory. The “Coming soon” root page is no longer served on a cache-bypassed request. The former placeholder, `default.php`, and old held release were moved outside the web root. The old page is preserved in a validated mode-600 archive.
- Dedicated database `u382139760_avinya_diag` was created and verified to have **zero tables before import**. Imported 36 schema-only tables and curated data: 60 active priced tests, seven referenced categories, role/permission definitions, and five confirmed brand settings. **Zero users, demo accounts, patients, appointments, reports or packages** were imported. The inactive CB234 draft and seeded time slots were not published. Existing `u382139760_ngo_staging` and Foundation data were not imported or modified. A mode-600 on-server database backup was created at `/home/u382139760/diagnostics-db-backup-20261227.sql`; this is not an offsite backup.
- Production config is at `/home/u382139760/domains/avinyacarefoundation.org/diagnostics.env` (mode 600), private report storage at `/home/u382139760/diagnostics-storage` (mode 700). `backend/config/bootstrap.php` was corrected not to load the parent website’s `.env`. The demo PDF was excluded from the deployed API; direct access to API source/config/log/resource directories returns 403.
- HTTPS homepage, deep links (`/tests/11`, `/contact`, `/book`), static assets, `/api/health`, `/api/public/home`, `/api/public/tests`, categories, packages and FAQs return HTTP 200. Catalogue API pagination reports **60** tests. Anonymous admin, patient reports and account endpoints return HTTP 401. HTTP redirects to HTTPS. Parent Foundation homepage returns HTTP 200.
- OpenCode Browser rendered the actual homepage and the 60-test catalogue with no reported console errors. A previously opened browser tab still showed the old page until **reload with cache bypass**; the new `index.html` now responds with `Cache-Control: no-cache, must-revalidate`. Visitors who cached the previous page may need a hard refresh or a cache-busting query parameter.
- **Not yet production-complete (status at 27 Dec 2026, later updated — see “Home collection restored + booking flow verified” above: six default slots were seeded and the patient account `manetejas00@gmail.com` exists and is signed in):** no operational time slots were copied from demo seed data, so online booking cannot complete. No admin or patient account was provisioned. Transactional login, registration, booking, report upload/download, email and payments were not exercised. Business confirmation of prices, home-collection availability, turnaround claims and operating schedule is still required. Do not represent these as verified workflows.

## 30 Improvements Status Summary

| Status | Count |
|---|---|
| IMPLEMENTED AND VERIFIED | 14 |
| ALREADY IMPLEMENTED | 7 |
| PARTIALLY IMPLEMENTED | 5 |
| NOT APPLICABLE | 8 |
| BLOCKED (require approval) | 3 |

*All 30 improvements have been classified. 14 implemented and verified, 7 already implemented, 5 partially implemented (colour contrast and keyboard navigation constrained by logo-derived brand palette), 8 not applicable (no large lists, no animations, stateless auth, etc.), 3 blocked (require infrastructure/business approval: autoscaling, uptime alerts, load testing).*

## Live observations — 27 Dec 2026

- **Interim update:** Replaced the isolated live diagnostics status page headline and title with an Avinya Diagnostics contact page. `https://diagnostics.avinyacarefoundation.org/` now returns HTTP 200 with `<title>Avinya Diagnostics | Contact</title>` and `<h1>Avinya Diagnostics</h1>`; the OpenCode Browser confirms the approved logo, slogan and phone link appear. This is **not** an application deployment. `/api/health` remains HTTP 403.
- Verified the on-server diagnostics directory is `/home/u382139760/domains/avinyacarefoundation.org/public_html/diagnostics`. Before editing its `index.html`, created and validated a mode-600 archive at `/home/u382139760/diagnostics-backup-20261227T071143Z.tar.gz` (SHA-256 `0a4886a5f34a5a24a7a626ca3591f55b12b189aadf0df03e9a226abccec364df`). Only the isolated `index.html` changed; the Foundation homepage still returned HTTP 200. This archive is on the same server, so it is not an offsite backup.
- hPanel lists only the `u382139760_ngo_staging` database under the current website; this is **not** an approved Diagnostics production database. The parent's `public_html/.env` exists, and `backend/config/bootstrap.php` would load it before any diagnostics-specific `.env` in the current directory layout. A dedicated DB and corrected environment isolation are required before publishing the PHP application.
- OpenCode Browser loaded `https://diagnostics.avinyacarefoundation.org/` and displayed **“Coming soon”**, not the application.
- HTTPS root returned HTTP 200; `/api/health` returned **HTTP 403**. DNS resolved to Hostinger addresses. This is not evidence that the PHP API or MySQL works.
- hPanel listed `diagnostics.avinyacarefoundation.org` as an existing website on **Business Web Hosting**, PHP **8.3**, with daily backups shown. Last deployment was from **`manetejas00/avinya-care-foundation`** commit `d9597af9`, not `avinya-diagnostics`. The File Manager opened `/domains/avinyacarefoundation.org`; the diagnostics-only document root has not been verified.
- No login, patient, admin, report, appointment, payment, upload, or database-write test was attempted. The remaining module checklist is **untested**, not passed.
- No server files or database records were changed. The placeholder remains live pending safe deployment.

---

## 1. TESTING ENVIRONMENT

| Item | Value |
|---|---|
| **Production URL** | https://diagnostics.avinyacarefoundation.org |
| **Environment** | Production (APP_ENV=production, APP_DEBUG=false) |
| **Database** | MySQL (production database on Hostinger) |
| **Browser** | OpenCode Browser (logged-in Chrome session) |
| **Test Accounts** | To be verified (existing authorized accounts) |
| **SSL Status** | To be verified (Let's Encrypt on Hostinger) |

---

## 2. MODULES TESTED (20 total)

### Module 1: Homepage and Public Pages
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Homepage at `/` — hero section, test cards, packages, CTA buttons

### Module 2: Login and Logout
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Login page at `/login` — email/password form, role-based redirect

### Module 3: Admin Authentication
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Admin routes at `/admin/*` — require authentication and role checks

### Module 4: Role-Based Access
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: RBAC enforced — Patient / CRM / Admin / Super Admin different access levels

### Module 5: Dashboard
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Admin dashboard at `/admin/dashboard` — statistics, charts, data overview

### Module 6: Diagnostic Test Catalogue
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: `/tests` page — search, filter by category, pagination, sort options

### Module 7: Test Details
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: `/tests/{id}` — test information, sample type, turnaround, pricing, preparation

### Module 8: Test Pricing
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Price display, discount percent, standard amount, selling price, 50% markup

### Module 9: Discounts and Profit Calculations
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Pricing service calculates selling = net × (1 + markup/100), profit = selling - net, margin = profit/selling×100 (min 20%)

### Module 10: Test Import Functionality
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Read-only preview only — do not import to production; CSV/XLSX import with validation

### Module 11: Appointment Management
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Book appointments, edit/reschedule, cancel, assign collection staff, status updates

### Module 12: Patient Workflows
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Patient profile, family members, invoices, reports, notifications

### Module 13: Booking and Tracking Functionality
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Book test → choose date/slot/collection method → tracking with TPL-YYYY-XXXXXX reference

### Module 14: Reports
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: PDF report download from patient account; verify report status (pending/uploaded/published/delivered)

### Module 15: File Uploads
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Report upload (PDF, max 5MB, MIME validation); storage outside public_html

### Module 16: Search and Filters
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Search bar, category filter, sort by name/price, pagination

### Module 17: Pagination
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Test catalogue pagination, page navigation controls

### Module 18: Forms and Validations
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Registration form, contact form, profile update, login validation

### Module 19: API Endpoints
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: /api/health, /api/public/home, /api/public/tests, /api/auth/login, /api/public/tests/{id}

### Module 20: Mobile Responsiveness
- [ ] Not yet tested (URL not accessible — awaiting deployment)
- [ ] Status: PENDING
- [ ] Notes: Test at mobile breakpoints (320px, 375px, 768px, 1024px+); responsive grid, hero section, test cards

---

## 3. BROWSER TESTING RESULTS

| Metric | Result |
|---|---|
| **Page Load Time** | To be measured (awaiting live URL) |
| **Console Errors** | To be recorded (awaiting live URL) |
| **API Success Rate** | To be recorded (awaiting live URL) |
| **Broken Assets** | To be recorded (awaiting live URL) |
| **SSL Certificate** | To be verified (awaiting deployment) |
| **HTTPS Redirection** | To be verified (awaiting deployment) |
| **Mobile Layout** | To be verified (awaiting deployment) |

---

## 4. API TESTING RESULTS

| Endpoint | Status | Response | Notes |
|---|---|---|---|
| `/api/health` | To be tested | To be recorded | Returns `{"status":"ok",...}` |
| `/api/public/home` | To be tested | To be recorded | Home page data with settings, categories, tests, packages |
| `/api/public/tests` | To be tested | To be recorded | Paginated test list with search/filter |
| `/api/public/tests/{id}` | To be tested | To be recorded | Single test details |
| `/api/auth/login` | To be tested | To be recorded | Bearer token authentication |
| `/api/auth/me` | To be tested | To be recorded | Get current user payload |
| `/api/auth/logout` | To be tested | To be recorded | Token revocation + logout |
| `/api/public/categories` | To be tested | To be recorded | Test categories list |
| `/api/public/packages` | To be tested | To be recorded | Test packages with items |

---

## 5. MOBILE TESTING RESULTS

| Breakpoint | Status | Notes |
|---|---|---|
| 320px (small mobile) | To be verified | Landscape/portrait layout, touch targets |
| 375px (small mobile) | To be verified | Standard phone layout |
| 768px (tablet) | To be verified | Tablet portrait/landscape |
| 1024px (laptop) | To be verified | Standard desktop |
| 1440px (ultrawide) | To be verified | Maximum content width |

---

## 6. OUTSTANDING BUGS (Pre-deployment)

| ID | Module | Description | Severity | Resolution |
|---|---|---|---|---|
| - | - | Awaiting live deployment to identify bugs | - | - |

---

## 7. DATA PRESERVATION STATUS

| Data Type | Status | Notes |
|---|---|---|
| **60 imported test records** | To be preserved | From Suburban Diagnostics price list; full pricing data |
| **10 legacy demo tests** | Should NOT be in production | From seeders.sql; fictional demo data with incomplete pricing |
| **Database backup** | To be created | Before deployment; stored at secure location |
| **Report files** | To be preserved | Any existing PDF reports from previous deployments |

---

## 8. DEPLOYMENT NOTES

- **QA performed after:** Successful deployment to `https://diagnostics.avinyacarefoundation.org`
- **Test accounts:** Use existing authorized accounts; do not create new patients/appointments in production
- **Payments:** Do not submit real payments (payment integrations are simulated)
- **Data modifications:** Do not modify or delete real diagnostic records during testing
- **Read-only verification:** Use read-only production verification wherever possible
- **Import functionality:** Test import preview only; no DB writes without explicit confirmation

---
*This report will be updated after live website QA testing (Phase 11).*

- **Production contact correction (28 Dec 2026):** Applied migration `2026_12_27_015_contact_phone.sql` to the Hostinger Diagnostics database. Pre/post read-only queries verified the old value was replaced with owner-approved `7447441116`, stale contact FAQ rows = 0 and migration marker = 1. The already-served frontend bundle hardcoded the prior number, so a phone-only JS hotfix (`index-contact-1a9d54f76a4e.js`) and updated `index.html` were uploaded only under `/domains/avinyacarefoundation.org/public_html/diagnostics`; the Foundation parent directory was not modified. hPanel showed a latest hosting backup dated 2026-12-27 16:16. Live `/contact` and homepage browser checks show the approved number; all `tel:` targets are `tel:7447441116`; the rendered pages and fetched hotfix bundle contain no old number; console errors = 0. No user rows, demo seed data, or unrelated app code changed.
