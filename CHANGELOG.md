# Changelog — Avinya Diagnostics

All notable changes to this project are documented here. Dates are IST.
The large 2026-12-24 → 2027-01-02 transformation is recorded in
[`docs/qa/FINAL_DEPLOYMENT_REPORT_2027-01-02.md`](docs/qa/FINAL_DEPLOYMENT_REPORT_2027-01-02.md)
and the many dated QA reports under `docs/qa/`. This file summarises the release closure.

## 2027-01-02 (follow-up) — Sticky selected-tests enquiry dock

### Improved
- `/tests` catalogue: when one or more tests are selected, a compact enquiry dock now stays
  visible while scrolling the catalogue. It is a sticky bottom bar that clears the mobile
  5-tab navigation with safe-area spacing (`bottom: calc(4.75rem + safe-area)`) and floats
  24px from the viewport bottom on `md+`. It shows the selection count and truncated test
  names, a Clear action, and the same WhatsApp `Enquire (n)` CTA/context as the full selection
  card (which remains in place for removing individual tests). No prices are included.

### Verified
- `tsc --noEmit` clean; unit 19/19; contract 7/7; production build succeeds.
- Real-browser checks against the production export at 390×844 and 1440×900: dock bounding box
  stays fixed after scrolling 1500px, does not overlap the mobile bottom nav (12px gap), causes
  no horizontal overflow, Clear removes dock and card together, and the dock WhatsApp href
  contains the selected test name with no price. Evidence:
  `docs/qa/screenshots/final-2027-01-02/dock-mobile-390.png` and `dock-desktop-pinned.png`.

## 2027-01-02 — Production release closure (`main` → `2de1ea0`)

### Added / changed
- **Idempotent catalogue snapshot** (`scripts/snapshot-catalogue.mjs`): when the live catalogue
  data is unchanged, `content/catalogue.snapshot.json` is left byte-for-byte untouched instead of
  rewriting only `generatedAt`. Rebuilds no longer leave timestamp-only working-tree churn.
- **Service worker v2** (`public/sw.js`, cache `avinya-diag-v2`): Next.js RSC / prefetch / `_rsc` /
  `__next.*.txt` requests bypass the service worker; navigations are network-first with offline
  fallback; only hashed assets/fonts/images use stale-while-revalidate. The previous catch-all
  could replay header-varying data requests and contributed to browser prefetch failures.

### Verified
- `npm run test:unit` **19/19**, `npm run test:contract` **7/7**, `npx tsc --noEmit` **0 errors**,
  `npm run build` succeeds (static export incl. ~190 test/detail pages; snapshot 60 tests,
  5 packages, 7 categories), and **65/65 tracked PHP files** pass `php -l`.
- Production workflow `Deploy production to Hostinger (Diagnostics)` dispatched with the required
  confirmation and **completed successfully** for merge commits `415854e` (run `53315811785`) and
  `2de1ea0` (run `53318023678`).
- Live audit: **86/86 sitemap + critical URLs HTTP 200**; strong security headers (strict CSP,
  HSTS `includeSubDomains`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
- Real-browser checks: `/tests` ARIA combobox returns fuzzy options (`thyroid` → 5 matches);
  WhatsApp enquiry links embed the selected test/package and contain **no prices**; mobile 390px
  has no horizontal overflow, correct 5-tab bar (Home · Tests · Packages · Enquire · More) and a
  13-link drawer with the EN/HI/MR language toggle; `/health-packages` renders 10 package cards.
- A browser-only `ERR_TOO_MANY_REDIRECTS` on prefetch requests was traced to **stale cached 301s
  in the long-lived QA browser profile**, not the server: clean prefetch URLs return 200 with
  navigation headers, trailing slash yields exactly one 301, and `cache: 'reload'` cleared it.

### Operations
- Pre-deploy backup `20270102T150055Z`: DB `u382139760_avinya_diag` (36 tables) gzipped under
  `~/db-backups/avinya-final-20270102T150055Z/`, plus a full diagnostics file archive under
  `~/avinya-release-backups/final-phase-20270102T150055Z/`; off-host DB copies in the operator's
  `%TEMP%\opencode\prod-backups`.
- `feature/production-ready-avinya` was merged (`--no-ff`: `415854e`, `2de1ea0`), deployed, verified,
  then deleted locally and on origin. Only `main` remains.

### Known follow-ups (unchanged from the prior report unless noted)
- Shared MySQL cutover (`acf_`/`avd_`/`adm_` + central RBAC handoff) remains **operator-gated**
  and is not applied; `SHARED_DB_ENABLED=false`.
- Authenticated admin click-testing and real payment flows still require staff/credentials.
- Live Lighthouse/PageSpeed scoring was unavailable this session (host bot block on headless
  Lighthouse; PageSpeed API quota 429). Local-build mobile Lighthouse: Performance 59,
  Accessibility 96, Best Practices 96, SEO 92, LCP ≈ 8.6 s (hero image weight) — see the closure
  report for the optimisation list.
