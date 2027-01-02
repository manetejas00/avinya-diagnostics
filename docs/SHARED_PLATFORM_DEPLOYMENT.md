# Avinya Shared Platform — Integration & Deployment Guide

**Scope:** `https://avinyacarefoundation.org/` (NGO) and `https://diagnostics.avinyacarefoundation.org/` (Diagnostics).
**Branch:** `integration/unified-avinya-platform` → `main`.
**Status:** Implementation complete for UI parity, WhatsApp enquiry flows, service areas, shared-schema migration package and central admin module links. Production database cutover and live workflow dispatch require authorised operator execution (see §7).

---

## 1. Architecture

| Concern | Implementation |
|---|---|
| Domains | Separate: NGO on `avinyacarefoundation.org`, Diagnostics on `diagnostics.avinyacarefoundation.org` |
| Frontend | Next.js 16 App Router static export (`out/`) + Tailwind v4 in both repos |
| Backend | PHP/MySQL APIs in each site (`api/` on NGO, `backend/api` equivalent on Diagnostics) |
| Shared DB | **One MySQL database per environment** (local `avinya_shared_local`, production on Hostinger), with table prefixes `acf_` (NGO), `avd_` (Diagnostics), `adm_` (central admin/RBAC) |
| Compatibility | `AvinyaPrefixedPDO` (NGO `api/db.php`) and `PrefixedPDO` (`backend/database/PrefixedPDO.php`) rewrite unprefixed SQL table references transparently when `SHARED_DB_ENABLED=true` |
| Central admin | NGO `/admin` adds a Diagnostics module group; Diagnostics `/admin` adds an NGO group; `/api/central-admin.php` exposes RBAC-filtered module catalogue and HMAC-signed handoff consumed by `/api/v1/shared-admin/handoff` |
| Brand separation | Distinct official logos, slogans, donation flows and contact usage; no NGO donation links or registration claims on Diagnostics |

### 1.1 Design and navigation parity
- NGO `components/site/Navbar.tsx` is the primary design reference: warm paper `#fbf9f6`, navy `#0b1c3f`, orange CTA `#c2520a` (4.66:1 against white), `Inter`, 16px header height `h-16`, `.container-site` max 76rem.
- Diagnostics `app/globals.css` now maps `--color-teal-*` aliases to the shared orange palette and uses the same warm neutrals, while preserving the approved Diagnostics logo and green wordmark.
- Both headers now share breakpoints: desktop nav at `xl` (≥1280px), hamburger below `xl`, phone CTA `2xl`, primary WhatsApp/Enquiry CTA `sm`, bottom mobile action bar `md:hidden`; active-link state, accessible dropdown toggles, Escape handling and body scroll lock.

### 1.1a Mobile app-like experience and PWA
- Both sites use a fixed five-tab bottom bar below `md`, with 52px touch targets, active pill/dot indicators and safe-area padding:
  - NGO: Home · Projects (`/services`) · Camps · Donate · More (opens the Radix navigation drawer).
  - Diagnostics: Home · Tests · Packages (`/health-packages`) · Enquire (dynamic WhatsApp) · More (opens the full-screen drawer).
- Diagnostics mobile drawer is rendered as a sibling of the sticky blurred header; rendering it inside `header` made `position: fixed` resolve against the `backdrop-filter` containing block and collapsed the drawer to the 64px header (the reported "mobile nav not visible" defect).
- Compact mobile header (`h-14`, 36px logo; `md:h-16`, 40px logo), main content bottom padding `calc(4.75rem + safe-area)`, no horizontal overflow verified at 320/360/390/393/430 px.
- Installable PWAs: `manifest.webmanifest`/`site.webmanifest` (192/512 + maskable icons), `sw.js` (network-first navigations, stale-while-revalidate static, never intercepts `/api/`), `PWARegister.tsx`, and `.htaccess` rules serving `.webmanifest` and no-cache `sw.js` with `Service-Worker-Allowed: /`.

### 1.2 Public forms and WhatsApp redirection
- NGO retains **only** the donation form (`/donate` + donation modal) and the Google-Forms-backed camp preregistration sync. The membership Google Form URL is configured through `NEXT_PUBLIC_MEMBERSHIP_GOOGLE_FORM_URL` (validated `docs.google.com/forms` URL); while unset it falls back to a prefilled WhatsApp enquiry rather than an invented link.
- All other public NGO `form_type` submissions and retired booking endpoints return `410 Gone` with a WhatsApp URL (`api/submit-form.php`, `server.mjs`, `.htaccess`).
- Diagnostics has no public `<form>` elements; retired `/public/contact`, `/public/cart/validate` and `/public/track/{ref}` return `410 Gone` with a WhatsApp URL (`backend/controllers/PublicController.php::retiredEnquiry`).
- All Diagnostics enquiry buttons use dynamic `lib/whatsapp.ts` templates containing the selected test/package/service, category, included tests and current page link, plus blank editable patient fields (name, age, gender, location, preferred date, home collection, additional requirements). **Prices are never included.** The approved number `7447441116` is the default so WhatsApp redirection works without extra configuration.

### 1.3 Service areas
- NGO: city-specific *service restrictions* (`Vasai–Virar & Mumbai`) removed from `content/brand.ts`, `content/home.ts`, `content/about.ts`, `content/faqs.ts`, `lib/seo.ts`, page metadata and `areaServed` JSON-LD. Office address and verified camp venue remain factual location data, not service limits.
- Diagnostics: Maharashtra & Goa only across pages, SEO and WhatsApp context. No Virar/Vasai/Mumbai service restrictions (only a named eye-care partner in Virar).
- Fictional Mumbai/Bandra provider seeds removed from NGO `api/db.php::seedDiagnosticProviders` and `services/healthcare/healthcareDb.mjs`.

### 1.4 Sample data policy
- Development/QA may use the fictional datasets in `database/seeders.sql` and `database/migrations/2026_12_25_002_crm_demo_data.sql` (Diagnostics) and `data/seed_*.json` (NGO), all explicitly marked fictional.
- Production never imports `database/seeders.sql`, `seeders.sql` or demo user accounts (`is_demo = 1`). No fabricated patient records, testimonials, achievements or statistics are published as genuine.

---

## 2. Safe shared-database migration

All files live in `shared-db/` in the Diagnostics repository. **Never run `database/schema.sql` on a populated database** — it contains `DROP TABLE` statements.

1. Back up BOTH existing production databases (`mysqldump --single-transaction`).
2. Create or choose the single target shared database for this environment (local: `avinya_shared_local`; production: Hostinger shared DB). Keep local and production strictly separate.
3. Set `SHARED_DB_HOST/PORT/NAME/USER/PASS` and run a dry run:
   ```bash
   php shared-db/migrations/migrate-shared-db.php --dry-run
   ```
4. Review the JSON report: rows to copy, duplicates skipped by natural/primary key, and any column mismatches. No source rows are deleted.
5. Run the real migration:
   ```bash
   php shared-db/migrations/migrate-shared-db.php
   ```
6. Verify counts with `--verify-only`, then set `SHARED_DB_ENABLED=true` and set the same `SHARED_ADMIN_API_SECRET` (≥32 random characters) in both sites' environment files:
   - NGO: `domains/avinyacarefoundation.org/.env.production` (or `.env`)
   - Diagnostics: `domains/avinyacarefoundation.org/diagnostics.env`
7. Run read-only smoke checks on both `/api/health`, `/api/public/tests`, `/api/central-admin.php?action=modules`.

**Collision safety:** legacy `users` tables are migrated into `adm_users` with site-scoped keys (`ngo:<id>`, `diag:<id>`), preserving password hashes and separating roles. Runtime PDO wrappers prefix all legacy table references so no application SQL rewrite is needed.

---

## 3. Centralized admin and RBAC

| Role | NGO modules | Diagnostics modules |
|---|---|---|
| `super_admin` | All NGO modules | All Diagnostics modules |
| `admin` | Submissions, camps, gallery, users, settings | Dashboard, tests, appointments, CRM |
| `manager` | Submissions, camps, gallery | Dashboard, tests, appointments, CRM |
| `ngo_admin` / `doctor` / `diagnostic_provider` | NGO-scoped only | None |
| `diag_admin` / `diag_staff` | None | Diagnostics-scoped only |

Cross-site handoff: authenticated NGO admin calls `POST /api/central-admin.php?action=handoff` → receives a 90s HMAC-signed token → Diagnostics `POST /api/v1/shared-admin/handoff` validates signature/expiry and issues a local session **only** if an active Diagnostics staff account with the same email already exists (no auto-provisioning).

---

## 4. Local development

- NGO: `npm.cmd run dev` (port 3001), `npm.cmd run dev:api`; tests: `npm.cmd test`
- Diagnostics: `npm.cmd run dev` (port 3006), `npm.cmd run dev:api`; tests: `npm.cmd run test:unit`, `npm.cmd run test:contract`, `node node_modules/typescript/bin/tsc --noEmit`
- Builds: `npm.cmd run build` in each repo.

---

## 5. Deployment

### NGO (`avinyacarefoundation.org`)
`.github/workflows/quality.yml` runs `npm test`, `npm run build` and `php -l` on all `api/**/*.php`. On success on `main`, `.github/workflows/deploy.yml` deploys to `domains/avinyacarefoundation.org/public_html` via Hostinger SSH secrets, preserving remote `.env`, `storage/`, `cache/` and `data/`, with automatic rollback if `scripts/live-smoke.mjs` fails.

### Diagnostics (`diagnostics.avinyacarefoundation.org`)
`.github/workflows/deploy-production.yml` requires a manual `workflow_dispatch` with `confirm=DEPLOY_PROD_DIAGNOSTICS`, builds via `deploy/build-hostinger.sh` and rsyncs `hostinger-release/public_html/` to the `PROD_PATH` secret (guarded to contain `diagnostics`). It does **not** touch the NGO parent `public_html`.

Environment variables to configure in GitHub Actions / Hostinger:
- Diagnostics: `NEXT_PUBLIC_WHATSAPP_NUMBER=917447441116` (or leave unset to use the built-in default), `SHARED_DB_ENABLED`, `SHARED_ADMIN_API_SECRET`, `INTEGRATION_API_KEY`.
- NGO: `NEXT_PUBLIC_MEMBERSHIP_GOOGLE_FORM_URL` (when confirmed), `SHARED_DB_ENABLED`, `SHARED_ADMIN_API_SECRET`, `DIAGNOSTICS_INTEGRATION_KEY`.

---

## 6. Post-deploy QA checklist (real browser, desktop/tablet/mobile)

1. Both homepages: header alignment, logo rendering, dropdown open/close via pointer and keyboard, hamburger drawer, bottom action bar, no horizontal overflow.
2. `https://diagnostics.avinyacarefoundation.org/tests/anti-ccp-cyclic-citrullinated-peptide-antibody-cb076` via GET and HEAD → `200`; browser console has no `403`/`404` on router prefetch.
3. Click Diagnostics test/package/service enquiry CTAs → `wa.me/917447441116` links contain the selected name, category, page link and blank editable patient fields, with no price strings.
4. NGO `/donate` form works; retired form types return `410` with WhatsApp URL; membership form uses Google Form URL when configured, WhatsApp fallback otherwise.
5. NGO pages contain no Vasai–Virar/Mumbai service restrictions; Diagnostics states Maharashtra & Goa only.
6. Admin login on both domains; module isolation by role; central admin catalogue reflects `SHARED_DB_ENABLED`.
7. `curl -I` checks on both sites for `/`, `/tests`, `/about`, `/services`, `/api/health`, unknown path `404`.

---

## 7. Known limitations / operator actions

- **No local PHP/MySQL runtime** in this workspace: PHP syntax is checked by NGO's GitHub Actions `php -l` gate; shared-DB SQL migration is structurally verified with Node but must be executed and verified against the target MySQL database by an authorised operator.
- **Production deployment** requires the `DEPLOY_PROD_DIAGNOSTICS` workflow dispatch (Diagnostics) and Hostinger SSH secrets (both), which are unavailable in this session.
- **Membership Google Form URL** is intentionally left unconfigured until the owner confirms the live `docs.google.com/forms` link.
- NGO's working tree contained ~400 pre-existing uncommitted deletions (`.agents/`, `.opencode/`, historical docs) that were preserved and **not** committed; local `npm test` fails on a missing historical doc as a result, while CI on the committed tree is unaffected.
