# Diagnostics responsive QA — 1 January 2027

> **Historical Vite-era report — superseded by the Next.js redesign (January 2027).** Route counts, `/login`, `/book`, `/account`, `/packages`, `/track` findings and Vite build notes below describe the earlier React 18/Vite SPA and are preserved only as an audit record. They are **not** current instructions or evidence for the Next.js public site. `tests/qa/responsive-contract.test.mjs` has been rewritten for the Next.js frontend (4/4 checks pass); see `README.md`, `EXISTING_ARCHITECTURE.md` and `docs/REDESIGN_REPORT_2027.md` for the current architecture and QA commands.

## Scope and evidence

This report covers **Avinya Diagnostics only** on branch `fix/diagnostics-responsive-admin-qa`. The app is React 18/Vite, React Router and plain CSS (not Next.js/Tailwind). Repository `AGENTS.md`, the master project knowledge base, and relevant local Git, brand, UI/UX, mobile and Playwright guidance were read. No additional agents or skills were installed in this branch. The working tree was clean on `main` at `e0ffae7` before branching.

The source route inventory below is from `src/App.jsx`: **52 leaf routes** (18 public including wildcard, 8 patient, 26 admin including wildcard). The app has 29 admin `<table>` instances, 43 admin `<form>` instances, 33 admin `<Modal>` instances, 6 public `<form>` instances and 3 patient `<form>` instances (source counts, not distinct workflows). A public `*` route renders the 404 page; admin `*` renders an admin not-found state. There are no explicit payment success/failure or 500 frontend routes. Backend APIs are outside this route count. Dynamic `:id` rows represent route patterns, not tested record IDs.

**Testing matrix at handoff:** `NOT TESTED` below reflects the initial agent handoff. The parent session subsequently performed the limited browser checks in the dated addendum below; the original matrix remains a record of the branch's untested authenticated states. Source inspection, a passing build and static contract tests must not be mistaken for cross-browser or CRUD validation.

| Website | Route | Page type | Mobile | Tablet | Desktop | Functional test | Status |
|---|---|---|---|---|---|---|---|
| Diagnostics | `/setup/super-admin` | Setup form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/` | Public home | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/about` | Public content | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/services` | Public content | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/tests` | Public listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/tests/:id` | Public detail | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/packages` | Public listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/packages/:id` | Public detail | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/home-collection` | Public content | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/cart` | Cart/checkout entry | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/contact` | Public form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/ngo-support` | Public content | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/faqs` | Public listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/track` | Public tracking | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/login` | Login form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/register` | Registration form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/book` | Protected booking form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `*` | Public 404 | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/account` | Protected dashboard | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/account/appointments` | Protected listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/account/appointments/:id` | Protected detail | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/account/family` | Protected family | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/account/reports` | Protected listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/account/invoices` | Protected listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/account/notifications` | Protected listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/account/profile` | Protected form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin` | Protected dashboard | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/crm` | Protected dashboard | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/crm/leads` | Admin listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/crm/leads/:id` | Admin detail | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/crm/activities` | Admin listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/appointments` | Admin listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/appointments/new` | Admin create form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/appointments/:id` | Admin detail/edit | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/home-collections` | Admin listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/samples` | Admin listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/reports` | Admin listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/payments` | Admin listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/tests` | Admin listing/modal form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/tests/import` | Admin import form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/pricing` | Admin listing/form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/categories` | Admin listing/form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/packages` | Admin listing/form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/seeders` | Admin restricted | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/patients` | Admin listing/form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/users` | Admin listing/modal form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/collectors` | Admin listing/form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/settings` | Admin settings/forms | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/faqs` | Admin listing/form | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/contact-messages` | Admin listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/audit-logs` | Admin listing | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |
| Diagnostics | `/admin/*` | Admin not found | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED |

## Changes and findings

- Admin grid children could retain intrinsic table width despite `.table-wrap { overflow-x: auto }`; dashboard and nested panels now permit shrinking, with table scrolling constrained locally instead of growing the whole page.
- `/admin/users` and `/admin/tests` preserve every existing field/action on mobile as labelled card rows. Desktop remains a semantic table; long cell values can wrap. Staff delete icon gained an accessible name.
- Filters stack with zero minimum intrinsic width at 640px; pagination buttons stay touch-sized and the button strip scrolls locally.
- Admin sidebar uses visible viewport height, can scroll independently, and caps its width on narrow devices; mobile open/close controls are at least 44px. Topbar title truncates instead of forcing sideways scrolling.
- Modal body uses `dvh` and safe-area padding to reduce clipping with mobile browser chrome. Coarse-pointer form controls have at least 16px font size to prevent iOS focus zoom.
- Existing `RequireAuth` source directs unauthenticated `/admin` visitors to `/login` with `state.from`; `LoginPage` routes staff with dashboard permission to `/admin`. This is **code inspection only**, not proof that the previously reported live redirect has been fixed. Do not alter production auth based on this alone.

## Verification and remaining work

- `npm.cmd run build`: **PASS** (Vite; existing 500 KB bundle warning). Build script generated SEO assets into ignored `dist` and public SEO files; no deployment.
- `node --test tests/qa/responsive-contract.test.mjs`: **PASS**, 4/4 static contract checks. `git diff --check`: **PASS**.
- No `lint` or `typecheck` script exists in `package.json`; no Playwright dependency is installed. Existing `tests/qa/browser-e2e.mjs` imports Playwright and performs database writes, so it was **not run** without a safe isolated QA environment. No live/production writes, payments or patient records were touched.
- **NOT TESTED:** all 52 routes in a browser at the requested viewports, actual devices, Chromium/Edge/Firefox/WebKit, auth/logout/redirect loops, API/CRUD, zero/one/many table rows, Lighthouse, WCAG scan, live integrations and screenshot comparisons. No screenshots or Lighthouse scores are claimed. Foundation inventory and testing are delegated to the parent session.
- **Production readiness: BLOCKED.** Re-run route-by-route browser QA with disposable credentials/data and isolated API, including 320/360/390/430/600/768/1024/1280/1440/1920/2560 widths, keyboard-open and landscape states, long strings, horizontal-overflow checks, and the `/admin` login redirect. Inspect remaining 27 admin tables (29 total; only two converted to cards), their per-table scrolling and usability. Test on physical phones before certifying the mobile interaction.

## Parent-session browser addendum — 1 January 2027

These checks took place **after** the agent's initial report. A local Vite server on this branch, without its PHP API, loaded the 16 public leaf routes (including `*`, invalid test/package IDs and `/ngo-support`) at 320 × 568, 768 × 1024 and 1440 × 900. Its proxy to `127.0.0.1:8000` failed with `ECONNREFUSED`, so data-backed pages showed fallback/empty states. No measured page-level horizontal overflow (`documentElement.scrollWidth > clientWidth`) appeared. The protected `/book` and `/admin` routes redirected to `/login` locally, as expected without a session. This establishes only shell rendering and document width, **not** data-backed functionality, visual quality or post-fix admin layout.

In the **live deployed version**, 15 public URL samples and all 26 admin route patterns were visited read-only at the same three widths using an existing staff browser session. Measured page-level overflow was absent in the rendered states, but the live deployment does **not** include this branch's changes. For dynamic admin details, invented IDs produced missing-record states, not populated details. `/account` displayed Access denied under that staff role. `/book` redirected the authenticated staff member to `/admin/appointments/new`; this is role-dependent, not proof of the patient booking flow. `/ngo-support` rendered **Page not found live**, although the branch's local route renders its intended page: a production/deployment discrepancy requiring investigation. HTTP 200 on a Vite SPA route does not mean the component was found.

| Route group (each route listed in the matrix above) | Local mobile/tablet/desktop | Live mobile/tablet/desktop | Functional status |
|---|---|---|---|
| Public `/`, `/about`, `/services`, `/tests`, `/tests/:id`, `/packages`, `/packages/:id`, `/home-collection`, `/cart`, `/contact`, `/ngo-support`, `/faqs`, `/track`, `/login`, `/register`, `*` | PASS (document-width check only) | PASS for sampled routes except `/ngo-support` (FAIL: not found); detail routes sampled with invalid IDs | NOT TESTED |
| `/book` | BLOCKED (login redirect) | Role-dependent staff redirect, not patient flow | NOT TESTED |
| `/admin`, `/admin/crm`, `/admin/crm/leads`, `/admin/crm/leads/:id`, `/admin/crm/activities`, `/admin/appointments`, `/admin/appointments/new`, `/admin/appointments/:id`, `/admin/home-collections`, `/admin/samples`, `/admin/reports`, `/admin/payments`, `/admin/tests`, `/admin/tests/import`, `/admin/pricing`, `/admin/categories`, `/admin/packages`, `/admin/seeders`, `/admin/patients`, `/admin/users`, `/admin/collectors`, `/admin/settings`, `/admin/faqs`, `/admin/contact-messages`, `/admin/audit-logs`, `/admin/*` | BLOCKED (no isolated staff session/API) | PASS for document width in rendered staff-accessible/missing-record states only | NOT TESTED |
| `/account`, `/account/appointments`, `/account/appointments/:id`, `/account/family`, `/account/reports`, `/account/invoices`, `/account/notifications`, `/account/profile` | BLOCKED (no patient login) | BLOCKED (staff role lacks patient access; only `/account` checked) | NOT TESTED |
| `/setup/super-admin` | NOT TESTED | NOT TESTED | NOT TESTED |

No production writes, payments, uploads, logout or account changes were performed. Local API-backed public states and post-fix admin layouts remain **BLOCKED**. This addendum is not a claim that all 52 routes passed functional QA, accessibility or cross-browser testing.

## Continuation on `fix/diagnostics-responsive-qa-continuation` — 1 January 2027

This pass used the connected Chrome browser against the local Vite frontend (no local PHP API or isolated credentials). No new dependencies, skills or agents were installed. The 52 source route patterns in the matrix above remain the complete frontend inventory. **16 public route samples** (including invalid detail IDs and the public wildcard) rendered a `<main>` and expected heading at every requested viewport: 320×568, 360×800, 390×844, 430×932, 600×960, 768×1024, 1024×1366, 1280×800, 1440×900, 1920×1080 and 2560×1440. These **176 viewport/route observations** found no document-level overflow (`documentElement.scrollWidth > clientWidth`). Four additional landscape viewport sweeps (568×320, 844×390, 1024×768 and 1366×1024) covered the same 16 samples (64 observations), likewise without document-level overflow. This is a **shell/width check in Chrome emulation**, not a visual, API, cross-browser, physical-device or WCAG pass. Invalid IDs showed API error states, not populated detail pages.

| Diagnostics route sample | 11 portrait/desktop widths | Four landscape widths | Functional evidence | Overall |
|---|---|---|---|---|
| `/`, `/services`, `/tests`, `/tests/invalid-qa-id`, `/packages`, `/packages/invalid-qa-id`, `/home-collection`, `/faqs` | PASS shell/width | PASS shell/width | BLOCKED: API returned 500 locally without PHP service | BLOCKED |
| `/about`, `/cart`, `/contact`, `/ngo-support`, `/track`, `/login`, `/register`, `/no-such-route-qa` | PASS shell/width | PASS shell/width | NOT TESTED end-to-end; navigation and empty login validation checked without writes | NOT TESTED |
| `/book`, 8 `/account` patterns, 26 `/admin` patterns | BLOCKED | BLOCKED | No isolated patient/staff sessions or data | BLOCKED |
| `/setup/super-admin` | NOT TESTED | NOT TESTED | Setup path intentionally not exercised | NOT TESTED |

**Reproduced/fixed:** On touch emulation, small public `.btn-sm` controls were shorter than 40px; the login password visibility button was shorter than 44px and public inputs computed below 16px. The coarse-pointer stylesheet now makes `.btn-sm` at least 44px high and public inputs 16px; the password visibility button is 44×44px. Local recheck at 320, 390, 568 landscape and 768 verified these computed dimensions without document overflow on `/login`, `/services` and `/ngo-support`. Login's empty-submit validation now links error text to the invalid fields with `aria-describedby`; the browser showed required email/password messages. The mobile menu opened, scrolled within the viewport, closed on Escape with focus restored, and navigating to Tests closed it and focused `<main>` after its animation frame. No server-bound form submissions were made.

**Live discrepancy:** Read-only Chrome visit to `https://diagnostics.avinyacarefoundation.org/ngo-support` rendered the public “Page not found” component. The deployed JavaScript asset `assets/index-contact-1a9d54f76a4e.js` contained “Page not found” but neither `/ngo-support` nor the local page's “Support beyond the laboratory” headline. The local route and component exist in `src/App.jsx` and render correctly at the same URL path. This is strong evidence that the deployed frontend asset does not contain the current route; it does **not** establish why that asset is deployed, nor whether server/CDN caches or release selection are responsible. Production uses a manual GitHub Actions Hostinger deployment; do not deploy until the intended commit, artifact and cache state are verified by an authorised operator.

**Screenshots:** Three after-fix **viewport** captures of the top of local `/ngo-support` are in `docs/qa/screenshots/diagnostics-ngo-mobile-320.png`, `diagnostics-ngo-tablet-768.png` and `diagnostics-ngo-desktop-1440.png`. They are representative samples, **not** full-page, all-route or before/after comparisons. The desktop image's raster width is 1425px because the 1440px emulated viewport includes a scrollbar.

**Verification:** `npm.cmd run build` passed (existing >500 KB chunk warning); `node --test tests/qa/responsive-contract.test.mjs` has five static checks (re-run after the test assertion correction); `git diff --check` had no whitespace errors. There is no lint/typecheck script. Existing `tests/qa/browser-e2e.mjs` and integration suites were not run: they can write to the database and require an isolated backend/test identities. Firefox, WebKit, Edge, Android/iPhone devices, populated admin listings, CRUD, payment, Lighthouse scores, full keyboard/contrast scan and API/auth redirects remain **BLOCKED or NOT TESTED**. Production readiness is **BLOCKED**.
