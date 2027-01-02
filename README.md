# Avinya Diagnostics

**Precision in Every Diagnosis.** An accessible diagnostic healthcare platform serving **Maharashtra and Goa**, focused on cancer-related diagnostics and preventive healthcare.

> **Upstream attribution:** The original repository was a doctor-appointment application ([Doctor-Appointment](https://github.com/Ujjalzaman/Doctor-Appointment) by Ujjalzaman, MIT License — see [`LICENSE`](./LICENSE)). It was rebuilt for pathology laboratory workflows, then the public frontend was migrated to Next.js App Router. Doctor consultation, public patient accounts, public login/registration, booking forms and cart flows were removed from the public site; internal staff administration and the Core PHP API are preserved.

## Public links

- **GitHub repository:** https://github.com/manetejas00/avinya-diagnostics
- **Configured public site origin:** https://diagnostics.avinyacarefoundation.org — default canonical origin (`NEXT_PUBLIC_SITE_URL` in `content/site.ts` / `lib/meta.ts`). Do not publish a tunnel hostname as a canonical URL.
- **Cross-website links:** `FOUNDATION` in `content/site.ts` is the single source of truth for links to Avinya Care Foundation (https://avinyacarefoundation.org). Avinya Diagnostics and Avinya Care Foundation are separate organisations with separate sites, data and administration.

## Current architecture

| Layer | Technology |
|---|---|
| Public frontend | Next.js 16 (App Router, static export `out/`), React 19, TypeScript, Tailwind CSS v4, lucide-react |
| Admin console | Preserved React admin views in `app/admin/_views/*` behind staff authentication (unchanged auth model) |
| Backend | Core PHP 8.2+ (no framework/Composer), PDO prepared statements, front controller `backend/index.php` |
| Database | MySQL 8 (InnoDB, utf8mb4), `database/schema.sql`, incremental `database/migrations/` |
| Hosting target | Hostinger shared hosting (Apache, exported static frontend + PHP API + MySQL); no Node daemon in production |

Key source locations:

- `content/site.ts` — approved brand facts, navigation, service content, FAQs, Foundation cross-links.
- `app/(site)/` — public routes: `/`, `/tests`, `/tests/[slug]`, `/health-packages`, `/cancer-screening`, `/eye-care`, `/insurance`, `/consultation`, `/service-areas`, `/mri-scan`, `/ct-scan`, `/services`, `/about`, `/faqs`, `/contact`, `/ngo-support`.
- `app/robots.ts`, `app/sitemap.ts` — generated SEO files (do not add conflicting `public/robots.txt` or `public/sitemap.xml`).
- `lib/whatsapp.ts`, `components/site/EnquiryButton.tsx` — contextual enquiry links.
- `lib/catalogue.ts`, `lib/fuzzy.ts`, `components/search/TestSearch.tsx` — catalogue snapshot and smart autocomplete.
- `scripts/snapshot-catalogue.mjs` — read-only catalogue snapshot build step.
- `deploy/hostinger-public-htaccess`, `deploy/build-hostinger.sh` — Hostinger static-export rewrite rules and release assembly.

## Public website principles

- **Information first:** service information, verified test prices, preparation and FAQs are public without login, account, form or booking.
- **Navigation (master brief §10):** Home, Diagnostic Tests, Cancer Screening, Health Packages, Eye Care, Insurance & Assistance, About Us.
- **Enquiries:** contextual buttons use the standard editable WhatsApp template in [`docs/WHATSAPP_ENQUIRY_FLOW.md`](docs/WHATSAPP_ENQUIRY_FLOW.md), including selected test/package/service names, included package tests, category and page link. Messages never include prices or payment amounts. WhatsApp opens only when `NEXT_PUBLIC_WHATSAPP_NUMBER` is set to a verified Diagnostics number; until then buttons call the official phone number **7447441116** and are labelled `Call to enquire`. For GitHub Actions releases, set the same value as the public `NEXT_PUBLIC_WHATSAPP_NUMBER` Actions variable; the production and staging workflows pass it into the static build.
- **Honest status:** MRI Scan and CT Scan are marked **Coming Soon** (`/mri-scan`, `/ct-scan`) with general educational content and FAQs; no launch dates, prices or booking. The ₹300 cancer-marker campaign and any unverified statistics remain disabled (`CANCER_MARKER_INITIATIVE.enabled: false`).
- **Medical safeguards:** tumour marker tests alone cannot diagnose or rule out cancer; insurance guidance promises no approval or eligibility; free assistance is not presented as a doctor consultation unless a qualified professional is available.
- **Admin:** internal staff authentication and role-based access are preserved; public routes never expose admin bootstrap or patient accounts. Removed public URLs (`/login`, `/register`, `/book`, `/cart`, `/track`, `/account`) receive 301 redirects to `/` in `deploy/hostinger-public-htaccess`.

## Branding and assets

- **Avinya Diagnostics** — slogan **Precision in Every Diagnosis.**
- Confirmed contact: **7447441116**; Instagram **@avinya.diagnostics**; Facebook **Avinya Diagnostics** (exact URLs in `content/site.ts`).
- Original logo assets live in `public/brand/`; `public/favicon.png` and `public/og-image.jpg` are site assets. Do not redraw or substitute approved logos, and do not use Avinya Care Foundation or NANA logos without owner authorization.
- Brand palette from the logo: orange `#f26b0f`, blue `#0b4ea2`, green `#3a9d32`, navy `#0b1c3f`, with light clinical surfaces.
- Illustrative imagery in `public/images/` is tagged as illustrative and is not presented as a photograph of an actual facility or event.

## Local setup

### Prerequisites

- Node.js 20+ and npm (use `npm.cmd` on Windows PowerShell if `npm.ps1` is blocked by execution policy)
- PHP 8.2+ with `pdo_mysql`, `fileinfo`, `json`, `mbstring` (for the API)
- MySQL 8.x (for the API)
- No Composer required

### Commands

```bash
npm install                       # install frontend dependencies
npm.cmd run dev                   # Next.js dev server on http://127.0.0.1:3006
npm.cmd run dev:api               # PHP API on http://127.0.0.1:8000 (separate terminal)
npm.cmd run build                 # snapshot-catalogue.mjs && next build -> out/
npm.cmd start                     # serve the static export (npx serve out)
npm.cmd run test:unit             # Node unit + site contract tests
npm.cmd run test:contract         # static responsive/navigation contract checks
npx tsc --noEmit                  # TypeScript check
bash deploy/build-hostinger.sh    # assemble hostinger-release/ (out/ + PHP API)
```

Create `.env` from `.env.example` for local API/database settings. Never commit secrets or publish demo credentials. `database/seeders.sql` contains fictional development/QA records and must not be imported into production.

## Documentation index

- [`AGENTS.md`](./AGENTS.md) — agent organization and brand rules
- [`EXISTING_ARCHITECTURE.md`](./EXISTING_ARCHITECTURE.md) — current checked-in architecture
- [`HOSTINGER_DEPLOYMENT.md`](./HOSTINGER_DEPLOYMENT.md) — Hostinger release/staging guide
- [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md) — preserved PHP REST API reference
- [`docs/AVINYA_DIAGNOSTICS_MASTER_PROJECT.md`](./docs/AVINYA_DIAGNOSTICS_MASTER_PROJECT.md) — brand and project knowledge base
- [`docs/REDESIGN_REPORT_2027.md`](./docs/REDESIGN_REPORT_2027.md) — Next.js migration report
- [`docs/qa/HTML_CLEANUP.md`](./docs/qa/HTML_CLEANUP.md) — static HTML export inventory
- `QA_TEST_CASES.md`, `docs/RESPONSIVE_QA_REPORT.md`, `SKILLS_AUDIT.md` — historical audit evidence (marked as such in each file)

## License & attribution

MIT License — see [`LICENSE`](./LICENSE). Retains upstream attribution to the Doctor-Appointment project (Ujjalzaman).

---

## Historical changelog (preserved)

### 25 December 2026: pricing management, single-lab home collection, cart & hero

> Historical record of the earlier Vite-era build; superseded by the Next.js public redesign described above.

- **Single laboratory:** the `test_centers` table/columns, `test_center` role, `centers.*` permissions, centre picker and `/admin/test-centers` page were removed. Historic centre rows are archived in `database/archive/2026-12-25_test_centers_backup.sql`. Existing appointments were preserved.
- **Test pricing management:** every test carries Net Amount, Standard Amount, Markup % (default 50), Selling Amount (`tests.price`), Discount %, Profit and Margin via server-side `PricingService` (minimum 20% gross margin). Admin UI: live pricing calculator, Pricing report page, `php backend/scripts/qa_pricing_test.php`.
- **Real price list import:** `database/data/suburban_price_list_2023.csv` (60 priced rows) → migration `2026_12_25_007_price_list_import.sql`. Category/sample type/turnaround derived and editable.
- **Home sample collection:** structured address validation, alternate contact, optional geolocation, collection-fee snapshot, blocked dates/holidays, collector status updates, dedicated admin **Home Collections** and **Sample Collectors** pages.
- **Cart (legacy):** localStorage cart, `/cart` review and `/book` wizard with `POST /api/public/cart/validate`. Both public routes were removed in the Next.js redesign.
- **Migrations:** `database/migrations/2026_12_25_004…007_*.sql` tracked in `schema_migrations`; `schema.sql`/`seeders.sql` updated for that build.
- **QA:** `backend/scripts/qa_pricing_test.php` and browser flows recorded in `QA_REPORT.md`, `HERO_SECTION_QA_REPORT.md`, `IMPLEMENTATION_REPORT.md`.
