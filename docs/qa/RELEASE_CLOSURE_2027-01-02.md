# Release Closure Report — Avinya Diagnostics

**Date:** 2 January 2027 (IST)
**Production:** https://diagnostics.avinyacarefoundation.org/
**Final `main` merge commit:** [`2de1ea0`](https://github.com/manetejas00/avinya-diagnostics/commit/2de1ea05a122ad80dbcd1fbf358965fff297a8fa)
**First release merge:** `415854ea75450877e1a10760135176886eefa5f6`
**Companion document:** [`FINAL_DEPLOYMENT_REPORT_2027-01-02.md`](./FINAL_DEPLOYMENT_REPORT_2027-01-02.md)
(the earlier same-day report covering the unified platform, PWA, WhatsApp and design system).

> Every result here was executed in this closure session. Untestable items are listed in §8.

---

## 1. Starting state found

- No `feature/production-ready-avinya` branch existed locally or on origin; all prior work was
  already on `main` with integration branches deleted.
- Production was effectively current at `d040897` (the last successful manual
  `Deploy production to Hostinger` run); `main` had one additional **test-only** commit
  (`9bf5e9a`, enquiry selection assertions) not separately deployed.
- One tracked file, `content/catalogue.snapshot.json`, was dirty with a **timestamp-only** change
  caused by the prebuild snapshot.

## 2. Changes made in this closure

1. `1fdcc0b` — **Idempotent catalogue snapshot.** `scripts/snapshot-catalogue.mjs` now compares the
   fetched catalogue (`source/categories/tests/packages`) with the tracked file and leaves the
   file untouched when data is unchanged. Verified: two consecutive runs print `unchanged` and
   `git status` shows no JSON modification.
2. `7836149` — **Service worker v2.** `public/sw.js` (cache `avinya-diag-v2`) stops intercepting
   Next.js RSC/prefetch/`_rsc`/`__next.*.txt` requests; navigations are network-first; static
   assets use stale-while-revalidate; old caches are purged on activate.

Both were merged to `main` with explicit `--no-ff` merge commits (`415854e`, `2de1ea0`) and
pushed. The `content/catalogue.snapshot.json` timestamp churn was reverted rather than committed.

## 3. Quality gates (executed)

| Gate | Result |
|---|---|
| `npm run test:unit` | **19/19 pass** (search, synonyms, WhatsApp templates, disclaimers, RBAC wrappers, static pages) |
| `npm run test:contract` | **7/7 pass** (nav labels, bottom nav, drawer portal, PWA manifest/SW, focus/reduced-motion, retired URLs, htaccess routes) |
| `npx tsc --noEmit` | **0 errors** |
| `npm run build` | **success** — snapshot 60 tests / 5 packages / 7 categories; static export incl. ~190 `/tests/[slug]` and package pages |
| `php -l` all tracked PHP | **65/65 pass** (PHP 8.2.12) |
| Production GitHub deploy | **success** for `415854e` (run `53315811785`, completed 15:14 UTC) and `2de1ea0` (run `53318023678`, completed 15:33 UTC) |

The production workflow is manual by design and requires the confirmation string
`DEPLOY_PROD_DIAGNOSTICS`; the dispatch was performed through the GitHub API with the operator's
stored Git credential (HTTP 204 accepted). The workflow rsyncs only the Diagnostics path
(`…/public_html/diagnostics`) with a guard that the target contains `diagnostics`.

## 4. Backup and rollback point (before deploy)

Timestamp `20270102T150055Z`:

- **Database:** `~/db-backups/avinya-final-20270102T150055Z/diagnostics-db-20270102T150055Z.sql.gz`
  — DB `u382139760_avinya_diag`, **36 tables**, gzip verified, 16,362 bytes.
- **File archive:** `~/avinya-release-backups/final-phase-20270102T150055Z/diagnostics-public_html-20270102T150055Z.tar.gz`
  (8,610,025 bytes).
- **Storage** is outside the web root at `~/diagnostics-storage` (`STORAGE_PATH` in
  `diagnostics.env`), and the environment file is `domains/avinyacarefoundation.org/diagnostics.env`
  — neither is touched by the rsync excludes.
- Off-host copies of both DB dumps: `%TEMP%\opencode\prod-backups\`.

**Rollback:** extract the file archive over `…/public_html/diagnostics` (preserve `api/logs` and
external storage), restore the SQL dump if data must be rewound, and redeploy a previous commit via
the same manual workflow. No database schema changes were made in this closure.

## 5. Live HTTP verification

- Full sitemap + critical-path audit: **86/86 URLs HTTP 200**, 0 unexpected redirects/errors
  (`/`, `/tests`, `/tests/[slug]`, `/health-packages` + detail, `/cancer-screening`, `/mri-scan`,
  `/ct-scan`, `/eye-care`, `/insurance`, `/consultation`, `/service-areas`, `/about`, `/contact`,
  `/faqs`, `/admin`, `/admin/login`, `sitemap.xml`, `robots.txt`, `sw.js`, `manifest.webmanifest`,
  `/api/health`).
- Security headers observed:
  `Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; … frame-ancestors 'none'`,
  `Strict-Transport-Security: max-age=31536000; includeSubDomains`,
  `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- `/api/health` returns 200 JSON; the catalogue snapshot source is the same live public API.

## 6. Real-browser verification (connected Chrome)

- **Autocomplete:** on `/tests`, typing `thyroid` opens the ARIA listbox with **5 options**
  (Thyroid Function Profile PR056, Anti Thyroid Antibody Panel CB063, TSH CB207, Total TFT PR148,
  PTH CB178); `aria-expanded=true`.
- **WhatsApp policy:** 8 `wa.me/917447441116` links on the tests view; decoded templates include
  the selected test name (e.g. *Thyroid Function Profile (TFT), Free*) and page URL with editable
  patient fields; automated scan found **0 price/₹/amount leaks**.
- **Mobile 390×844:** `/tests` renders 24 test-card links with **no horizontal overflow**; bottom
  bar shows **Home · Tests · Packages · Enquire · More**; the More drawer has **13 links**
  (Home, Diagnostic Tests, Cancer Screening, Health Packages, Eye Care, Insurance & Assistance,
  About, FAQs, Contact, Avinya Care Foundation, and the EN/हिंदी/मराठी language control).
  `/health-packages` shows 10 package cards and 8 WhatsApp links, no overflow.
- **Console:** after the SW v2 update and clearing the profile's stale redirect cache, the page
  console was error-free.

### The `ERR_TOO_MANY_REDIRECTS` finding (explained, not a server defect)

During the first mobile/desktop passes the long-lived QA Chrome profile logged
`ERR_TOO_MANY_REDIRECTS` for prefetch requests to `/cancer-screening`, `/health-packages` and
`/insurance`. Investigation proved the **server is correct**:

- clean URLs with `Sec-Fetch-Dest: document`, `Sec-Purpose: prefetch` and RSC headers → **200**;
- trailing slash → exactly **one** `301` to the clean URL → 200;
- in-page `fetch(..., { cache: 'no-store' })` → **200, not redirected**;
- `fetch(..., { cache: 'reload' })` followed by a fresh page load made the same prefetches return
  **200 with zero console errors**.

The profile had tested every `.htaccess` iteration since 24 Dec and had cached obsolete permanent
redirects; hard reload bypasses the main document cache but not subresource prefetch cache. Real
first-time visitors and the fresh Lighthouse profile do not carry those entries.

## 7. Performance evidence

- Live warm-cache browser timing on the homepage: **TTFB ≈ 297 ms, FCP ≈ 812 ms, DCL/load ≈ 0.84–0.89 s,
  CLS 0**, 31 resources, ~3 KB transferred (cached).
- Fresh-profile **Lighthouse** on the **local static export** (mobile simulated throttling; the
  live host returned 403 to headless Lighthouse and PageSpeed API quota was exhausted):

  | Site | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |
  |---|---:|---:|---:|---:|---:|---:|---:|---:|
  | Diagnostics | **59** | **96** | **96** | **92** | 3.0 s | 8.6 s | 420 ms | 0 |

  LCP is the hero visual/text block; total ≈ 1.44 MiB (hero JPG ≈ 110 KB, logo ≈ 123 KB,
  two main JS chunks ≈ 224 + 162 KB, 2 render-blocking resources, ~750 ms unused JS).
  Recommended: responsive hero derivatives + preload, defer/ split the large chunks, and audit
  the partner/logo images. Re-measure on the live domain with a PageSpeed API key or after
  allowing the Lighthouse user-agent through host bot protection.

## 8. Remaining / blocked items

1. **Shared database cutover and central RBAC handoff** not executed (no production DB change was
   made; requires the documented backup + maintenance window; `SHARED_DB_ENABLED` stays false).
2. **Authenticated admin flows and real booking/payment transactions** were not click-tested
   end-to-end (requires staff credentials / approved test data); the public Next surface is
   WhatsApp-only and the legacy payment simulation remains disabled per the prior audit.
3. **Live Lighthouse/PSI scores** unavailable this session (host 403 + API quota); local-build
   scores and live timings are provided instead of invented numbers.
4. **Eye-care / insurance / MRI / CT availability** remain copy-gated as in prior reports
   (MRI/CT “Coming Soon”; no fabricated services).
5. The public repository contains `HOSTINGER_DEPLOYMENT_KEYS.md` with non-secret connection
   metadata; consider a private repo / private vault and key rotation policy.

## 9. Final Git state

- `feature/production-ready-avinya` deleted locally and on `origin` after successful deploy and
  verification; `main` is the only branch, synchronized with `origin/main`.
- Evidence screenshots: `docs/qa/screenshots/final-2027-01-02/`.
