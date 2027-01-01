# Diagnostics responsive QA — 1 January 2027

## Scope and evidence

This report covers **Avinya Diagnostics only** on branch `fix/diagnostics-responsive-admin-qa`. The app is React 18/Vite, React Router and plain CSS (not Next.js/Tailwind). Repository `AGENTS.md`, the master project knowledge base, and relevant local Git, brand, UI/UX, mobile and Playwright guidance were read. No additional agents or skills were installed in this branch. The working tree was clean on `main` at `e0ffae7` before branching.

The source route inventory below is from `src/App.jsx`: **52 leaf routes** (18 public including wildcard, 8 patient, 26 admin including wildcard). The app has 29 admin `<table>` instances, 43 admin `<form>` instances, 33 admin `<Modal>` instances, 6 public `<form>` instances and 3 patient `<form>` instances (source counts, not distinct workflows). A public `*` route renders the 404 page; admin `*` renders an admin not-found state. There are no explicit payment success/failure or 500 frontend routes. Backend APIs are outside this route count. Dynamic `:id` rows represent route patterns, not tested record IDs.

**Testing matrix:** `NOT TESTED` means no browser/functional execution for that route in this branch. Source inspection, a passing build and static contract tests must not be mistaken for cross-browser or CRUD validation. Parent session owns the Foundation project and live browser audit.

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
