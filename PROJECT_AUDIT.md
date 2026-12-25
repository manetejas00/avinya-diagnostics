# PROJECT AUDIT — Avinya Diagnostics

**Audit date:** 25 December 2026 (Asia/Kolkata)
**Project:** `/Users/tejasmane/Documents/Projects/avinya-diagnostics`
**Branch / commit:** `main` at `851f1a6` (working tree clean at audit start)
**Audit type:** Read-only source, database, live-data, security and functionality audit. **No business record, price, test or setting was modified.**
**Companion reports:** `LIVE_DATA_AUDIT.md` · `DATABASE_INTEGRITY_REPORT.md` · `PRICING_AUDIT.md` · `FUNCTIONALITY_AUDIT.md` · `SECURITY_AUDIT.md` · `SKILLS_AUDIT.md` · `IMPLEMENTATION_PLAN.md`
**Previous audit docs archived:** `docs/archive/*-2026-12-25-pre-live-data-audit.md`

---

## 1. Stack as actually built (vs brief assumptions)

| Layer | Brief assumes | Actual in repo |
|---|---|---|
| Backend | **Laravel** | **Core PHP 8 + raw PDO** — no Composer, no Laravel, no ORM, no Eloquent. Front controller `backend/index.php` → `backend/config/bootstrap.php` → `backend/routes/api.php` (hand-rolled regex Router). *(Stack mismatch to note; the repo's design is a deliberate, working Core PHP API — see `IMPLEMENTATION_PLAN.md` §2.)* |
| Frontend | React | React 18.3 + Vite 5.4 + react-router-dom 6 + axios + lucide-react + recharts + react-hot-toast. Context-only state (`AuthContext`, `CartContext`), plain CSS (`src/styles/app.css`, `extra.css`, `hero.css`). No GSAP, no UI kit, no test runner. |
| Database | MySQL | MySQL 8.0.46, database `avinya_diagnostics` on `127.0.0.1:3306`; schema bootstrap in `database/schema.sql`; incremental `database/migrations/2026_12_25_001…007_*.sql`, tracked in `schema_migrations` (all 7 applied). |
| Hosting | Hostinger | `deploy/build-hostinger.sh` (release → `hostinger-release/`) + `deploy/deploy-hostinger-staging.sh` (SSH + mysql CLI, migration runner). No Hostinger deploy has been executed from this environment. |
| Staging URL | — | `https://ethernet-guests-geographic-montreal.trycloudflare.com/` is a Cloudflare quick tunnel to the **local** Vite (5173) + PHP (8000) dev servers and the **local** database. |

## 2. Repository inventory (audited)

| Area | Count | Notes |
|---|---|---|
| Backend controllers | 13 | `backend/controllers/` — all `/admin/*` endpoints check `Auth::requirePermission()` inside actions |
| Backend services | 12 | `backend/services/` incl. `PricingService`, `AppointmentService`, `TestService`, `SettingsService`, `DashboardService`, `SampleService`, `ReportService`, `PaymentService`, `PatientService`, `UserService`, `CrmService`, `TokenService` |
| Helpers | 12 | `Auth`, `Audit`, `Constants`, `Cors`, `Env`, `HttpException`, `Logger`, `Pagination`, `RateLimiter`, `Request`, `Response`, `Upload`, `Validator` |
| Backend scripts | 3 | `import_price_list.php`, `qa_pricing_test.php`, `generate_demo_pdfs.php` |
| API routes | 120 registrations | `backend/routes/api.php` (public, auth, patient, admin) |
| Migrations | 7 | `database/migrations/2026_12_25_001…007` |
| DB tables | 35 | see `DATABASE_INTEGRITY_REPORT.md` |
| Public pages | 16 | `src/pages/public/` (Home, About, Services, Tests, TestDetail, Packages, PackageDetail, HomeCollection, Cart, BookAppointment, Contact, Faqs, Track, Login, Register, NotFound) |
| Patient pages | 8 | `src/pages/patient/` |
| Admin pages | 23 | `src/pages/admin/` |
| Shared components / contexts | 11 / 2 | Modal, Pagination, PriceBlock, PricingCalculator, ProgressTracker, StatusBadge, RequireAuth, States, BrandLogo, IllustrativeImage, InvoiceModal; AuthContext, CartContext |

## 3. Domain architecture (verified)

- **Single laboratory (verified in DB + code):** `test_centers` table absent, zero `%center%` columns, no `test_center` role, no `centers.*` permissions, only `database/schema.sql` DROP guard + seeders' migration record mention the retired name. Collection staff are employees (`collection_staff` = 6 rows, 5 active); slot/daily capacity is global.
- **Catalogue:** `tests` (70 rows) + `test_categories` (8) + `test_packages` (5) + `test_package_items` (19). Pricing columns: `price` (= Selling Amount), `net_amount`, `standard_amount`, `markup_percent`, `profit_amount`, `profit_margin_percent`, `discount_amount`, `discount_percent`, `pricing_status`.
- **Pricing logic:** centralised in `backend/services/PricingService.php` (compute, validation, storage columns) — used by `TestService::adminTestCreate/Update`, `adminBulkPricing`, and the importer. Admin gating: `pricing.view` / `pricing.manage`; internal fields stripped in `AdminTestController::stripInternalPricing()`.
- **Bookings:** `appointments` (41 rows) with structured home-collection columns, `appointment_tests` snapshots (price, standard, discount %), `appointment_status_history` (205 rows, actor + timestamp), `sample_collections` (35), `sample_tracking` (57), `laboratory_samples` (19), `collector_on_the_way` / `collector_arrived` statuses.
- **Reports/payments:** `reports` (26) + `report_files` (13) private storage with authenticated downloads; `invoices` (41) + `payments` (41) — simulated online payment (no gateway configured, clearly labelled in UI).
- **CRM:** `crm_leads` (15), `crm_activities` (37); contact form auto-creates leads.
- **Settings:** `laboratory_settings` (14 keys) — lab name, slogan, phone, socials, address (blank by design), capacity, home collection enabled/charge, operating hours (blank), report contact (blank), cancellation policy, report note (demo wording).
- **Auth:** opaque 64-hex bearer tokens, SHA-256 hashed in `auth_tokens` (TTL 7 days), bcrypt passwords, login rate limit, `Auth::requireRole/requirePermission/requireAnyPermission/hasPermission`. Roles: super_admin, lab_admin, crm, lab_technician, collection_staff, patient, disabled (inert).

## 4. Frontend architecture (audited)

- `src/App.jsx`: public routes under `PublicLayout` (`/`, `/tests`, `/tests/:id`, `/packages`, `/packages/:id`, `/home-collection`, `/cart`, `/track`, `/login`, `/register`, `/book` guarded by `RequireAuth roles=['patient']`), patient `/account/*`, admin `/admin/*` with per-route permission guard + `AdminLayout` sidebar from `hasPermission`.
- Cart: `CartContext` (localStorage `avinya_cart_v1`), server re-validation via `POST /public/cart/validate`, `/cart` → `/book` wizard.
- Pricing display: shared `PriceBlock` (selling, struck standard, `% off`); no internal cost fields consumed client-side.
- Admin: `AdminTestsPage` + `PricingCalculator`, `AdminPricingPage` (report + bulk markup), `AdminHomeCollectionsPage`, `AdminCollectorsPage`, `AdminSettingsPage` (settings/time slots/holidays), dashboard with 11 metric cards.
- Hero: `hero-v2` section with dedicated `public/images/hero/home-sample-collection-hero.jpg`, CSS-only motion, reduced-motion support.

## 5. Audit findings summary (detail in companion reports)

| # | Finding | Severity / type | Report |
|---|---|---|---|
| 1 | Backend is Core PHP, not Laravel (brief says Laravel) | Stack mismatch — informational | this file §1 |
| 2 | 60 supplied tests imported and reconciled exactly (0 mismatches); `CB234 Vitamin B12` missing because the sheet has blank price cells | Data gap — needs real price | `LIVE_DATA_AUDIT.md` |
| 3 | 10 original seed/demo tests (HEM-001…SER-001) are still **active** in the live `tests` table — not part of the supplied list, fictional prices, `pricing_status = incomplete` | Data hygiene — needs approval | `LIVE_DATA_AUDIT.md`, `IMPLEMENTATION_PLAN.md` |
| 4 | 3 duplicate **names** between legacy demo tests and imported tests (Lipid Profile, LFT, KFT) | Data hygiene — resolved by #3 | `LIVE_DATA_AUDIT.md` |
| 5 | 5 demo packages reference only the legacy demo tests (1–10) | Data hygiene — needs approval | `FUNCTIONALITY_AUDIT.md`, `IMPLEMENTATION_PLAN.md` |
| 6 | Derived fields not present on supplied sheet (category, sample type, TAT, home-collection flag, 4 completed/cleaned names); 60 imported descriptions/prep instructions empty | Business confirmation needed | `LIVE_DATA_AUDIT.md` |
| 7 | Pricing: all 60 valid tests at 50% markup → 33.33% margin; stored values match formulas exactly; no negative discounts; system enforces 20% margin on save/publish/bulk | Pass | `PRICING_AUDIT.md` |
| 8 | Live pricing exposure: no internal pricing keys in any public response; CRM role stripped + 403 on bulk pricing | Pass | `SECURITY_AUDIT.md` |
| 9 | 4 early-stage seeded appointments have no `sample_collections` row yet (created lazily on first assign/status action) | Informational — by design | `DATABASE_INTEGRITY_REPORT.md` |
| 10 | Website + admin navigation, forms, pricing calculator, cart and checkout pages render and function; no console errors; no mobile overflow | Pass | `FUNCTIONALITY_AUDIT.md` |
| 11 | Payments simulated; notifications in-app only (no email/SMS/WhatsApp provider); `APP_DEBUG=true` in local `.env` | Known limitation / config note | `SECURITY_AUDIT.md`, `FUNCTIONALITY_AUDIT.md` |

## 6. Audit integrity statement

- No `INSERT`, `UPDATE`, `DELETE`, `ALTER`, `DROP` or `TRUNCATE` was executed against `avinya_diagnostics` during this audit.
- Backup taken before the audit: `backups/avinya_diagnostics_20261225-234721.sql.gz` (sha256 `1865dae7…a5215`), verified by restore-read into a scratch database that was then dropped (`DATABASE_INTEGRITY_REPORT.md` §2).
- The only database rows touched during the audit were login session rows (`auth_tokens`, `users.last_login_at`) created by signing in for the browser audit; before/after snapshots of all business tables were identical.
