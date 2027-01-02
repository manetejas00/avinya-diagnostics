# Final Deployment Report — Unified Avinya Platform

**Date:** 02 Jan 2027 (IST)
**Sites:** https://avinyacarefoundation.org/ · https://diagnostics.avinyacarefoundation.org/
**Branch workflow:** `integration/unified-avinya-platform` → `feature/mobile-app-pwa` → `feature/premium-design-system`, each merged to `main` (fast-forward), pushed, then deleted. Both repositories currently have only `main`.

> Evidence rule followed: nothing was marked passed without a command, browser evaluation, or live HTTP check. Items that could not be executed in this environment (PHP/MySQL runtime, authenticated admin actions, real payment) are explicitly listed as remaining.

---

## 1. What was delivered

### Navigation & responsive behaviour (both sites)
- Unified breakpoints: desktop nav at `xl` (≥1280px), hamburger + drawer below `xl`, five-tab fixed bottom bar below `md`.
- Desktop accessible dropdowns (hover/click, `aria-expanded`/`aria-haspopup`, Escape and outside-click close), active-page states and `aria-current`.
- Diagnostics mobile drawer **critical bug fixed**: it was rendered inside the sticky `backdrop-blur` header, so `position: fixed; inset:0` resolved against the header containing block and the menu collapsed to a 64px strip. The drawer is now a sibling after `</header>` and measures full viewport height (verified 390×844 live).
- Compact mobile header (`h-14`/36px logo; `md:h-16`/40px), content padding `calc(4.75rem + safe-area)`, 52px bottom-nav targets.

### Mobile app-style bottom navigation (exact requested labels)
- NGO: **Home · Projects · Camps · Donate · More** (`components/site/MobileActionBar.tsx`).
- Diagnostics: **Home · Tests · Packages · Enquire · More**; Enquire is a dynamic WhatsApp deep link and More opens the full drawer via a custom event.
- Active pill + 4px dot indicator, safe-area padding, no overlap with WhatsApp floating controls (NGO dock is desktop-only).

### PWA (both sites independently installable)
- Diagnostics `public/manifest.webmanifest`; NGO upgraded `public/site.webmanifest` — names, theme/background colours, 192/512 + maskable icons.
- Identical-pattern `public/sw.js`: network-first navigations, stale-while-revalidate static assets, `/api/` and cross-origin never intercepted, old caches purged.
- `PWARegister.tsx` registers `/sw.js` immediately when `readyState === 'complete'` (the initial `load` listener could miss the event).
- `.htaccess` serves `.webmanifest` and sets `Cache-Control: no-cache` + `Service-Worker-Allowed: /` for `sw.js`.
- **Live verification:** both production origins expose the active service worker (`navigator.serviceWorker.getRegistration()` returned the live `sw.js` URL).

### Shared premium design system v1
- Canonical spec `design-system/AVINYA_DESIGN_SYSTEM.md` and identical token file copied to `styles/avinya-tokens.css` in both repos.
- Fonts: **Plus Jakarta Sans** (headings) + **Inter** (body), self-hosted via `next/font/google` in both root layouts.
- 8-point spacing tokens (8/16/24/32/48/64/80/96), fluid clamp type (hero 36→64px, section 28→40px, subhead 20→24, body 16→18), elevation/radius/motion tokens (150/200/250ms, `cubic-bezier(.22,1,.36,1)`).
- 60-30-10 light palette: warm paper/white surfaces, navy/blue brand, orange CTA (orange-700 `#c2520a` = 4.66:1 on white), healthcare-green semantic states. Diagnostics' teal token aliases were remapped to the shared orange system; logo green retained.
- `.av-card`, `.av-card-hover`, `.pressable`, `.type-hero/section/subhead`, reduced-motion and coarse-pointer 44px helpers.
- Hero H1 and all section-H2 clamps upgraded across 20 TSX files.

### Diagnostics `/tests` autocomplete
- `CatalogueBrowser.tsx` search now exposes an ARIA combobox + listbox: up to 8 fuzzy suggestions with category/code subtitle, ArrowUp/Down cycling, Enter opens the highlighted test, mouse selection, outside-click and Escape handling; typing still filters the catalogue. Verified in a real browser (`cbc` → 5 options → ArrowDown + Enter navigated to the selected `/tests/<slug>`).

### Forms & WhatsApp policy
- NGO retains the donation flow and the Google-Forms-backed camp preregistration sync; membership Google Form is configured via `NEXT_PUBLIC_MEMBERSHIP_GOOGLE_FORM_URL` (validated `docs.google.com/forms` URL; unset → WhatsApp fallback — no invented form URL).
- All other NGO public form types return **410 Gone + WhatsApp URL** (`api/submit-form.php`, `server.mjs`); retired booking endpoints are 410 in `.htaccess`.
- Diagnostics retired `/public/contact`, `/public/cart/validate`, `/public/track/{ref}` to `PublicController::retiredEnquiry` (410 + WhatsApp URL). Diagnostics has no public `<form>`.
- WhatsApp templates include selected test/package/service, included tests, category, current page and blank editable patient fields (name/age/gender/location/date/home collection/notes); **no prices**. Approved number `917447441116` is the built-in default; `wa.me` links verified with country code.

### Service areas
- NGO public copy, metadata keywords and JSON-LD `areaServed` no longer restrict to Virar/Vasai/Mumbai → **Maharashtra**; factual office address and verified camp venue retained. Fictional Mumbai/Bandra provider seed and default clinic removed.
- Diagnostics remains **Maharashtra & Goa only**; no Virar/Vasai/Mumbai service restrictions found.

### Shared database + central admin (implemented, cutover operator-gated)
- User-approved architecture: one MySQL DB per environment with prefixes `acf_` (NGO), `avd_` (Diagnostics), `adm_` (central RBAC).
- `shared-db/schema/00_central_admin.sql` (6 `adm_` tables + 6 roles + 49 permissions), `01_ngo_tables.sql` (18), `02_diag_tables.sql` (36), idempotent `migrate-shared-db.php` (`--dry-run`, `--verify-only`, natural-key upserts, site-scoped `ngo:<id>`/`diag:<id>` user consolidation — no DROP/DELETE on source data), env template and `SCHEMA_NOTES.md`.
- Transparent PDO prefix bridges: NGO `AvinyaPrefixedPDO` in `api/db.php`; Diagnostics `PrefixedPDO` + `Database.php` gate on `SHARED_DB_ENABLED=true`.
- Central admin: NGO `api/central-admin.php` (RBAC module catalogue + 90s HMAC handoff); Diagnostics `POST /api/v1/shared-admin/handoff` verifies HMAC/expiry and only creates a session for an existing active staff account (no auto-provisioning). Both admin sidebars cross-link role-gated modules.

### Server/hosting fix (root cause of the reported 403)
- `deploy/hostinger-public-htaccess`: removed `tests`/`services` from the source-folder deny rule, `DirectorySlash Off`, clean-URL→`.html` rewrite without `!-d`, `[END]` to stop rewrite re-entry, guarded real-404 fallback (`REDIRECT_STATUS`, `!-f`, `!-d`, `/404.html` exemption), nested-admin noindex via `SetEnvIf`, `-MultiViews`, MIME type and service-worker headers.

---

## 2. Verification evidence

### Automated (this machine, Node 26)
| Suite | Result |
|---|---|
| Diagnostics unit tests (`npm run test:unit`) | **19/19 pass** |
| Diagnostics contract tests (`npm run test:contract`) | **7/7 pass** (added bottom-nav labels, drawer-portal, PWA manifest/SW assertions) |
| TypeScript (`tsc --noEmit`) | **0 errors** |
| Diagnostics production build | success (static export incl. `sw.js`, `manifest.webmanifest`, icons) |
| NGO `npm test` | 82 pass / 3 skipped / **1 pre-existing local failure**: missing `docs/HOSTINGER_DEPLOYMENT.md` because of ~400 pre-existing uncommitted working-tree deletions in that repo; the committed file exists in CI, whose quality gate was **success** |
| NGO production build | success (incl. `sw.js`, updated manifest, maskable icons) |
| Shared-DB SQL structural verification | 60 tables / 71 statements / 0 errors; no `DROP TABLE`; all `CREATE TABLE IF NOT EXISTS` |
| htaccess route emulation | **0 mismatches** over 80 sitemap URLs, 26 probes, 234 HTML routes, 986 files |

### Real browser matrix (Chromium via browse MCP)
- Viewports **320/375/390/430/768/1024/1440/1920**, pages: `/`, `/tests`, `/health-packages` (Diagnostics) and `/`, `/camps`, `/donate` (NGO): **zero horizontal-overflow failures**; bottom bars render below 768, desktop nav at 1440/1920, hamburger in the tablet gap.
- Fluid hero H1 measured: **36px at 320 → 64px at 1440/1920**.
- Diagnostics live (`?v=3a2942b/ef69716` checks): bottom labels exact; More drawer **390×844, 13 links**; package tab navigates to `/health-packages`; WhatsApp href `https://wa.me/917447441116?text=…`; SW active; no console errors on the previously failing test-detail route.
- NGO live: bottom labels exact; More dialog full-height, 12 links; SW active; page text no longer contains the Virar/Vasai/Mumbai service restriction.
- Live HTTP (curl, no redirect following): Diagnostics `/`, `/tests`, `/about`, `/services`, `/api/health` = 200; **HEAD `/tests/anti-ccp-…-cb076` = 200** (the originally reported 403); its `.txt` RSC payload 200; unknown path = **404**; both `/sw.js` and manifests = 200.

### Screenshots (`docs/qa/screenshots/`)
- Local viewport sweep: `ngo-desktop/tablet/mobile-local.png`, `diag-desktop/tablet/mobile-local.png`
- Defect/fix evidence: `diag-mobile-drawer-fixed-390.png`, `diag-mobile-bottomnav-390.png`, `ngo-mobile-bottomnav-390.png`, `ngo-mobile-drawer-390.png`, `diag-tests-autocomplete-1440.png`
- Production: `diag-live-mobile-home-390.png`, `diag-live-mobile-drawer-390.png`, `ngo-live-mobile-home-390.png`, `ngo-live-mobile-drawer-390.png`

### CI/CD
- NGO: Quality Gate **success** and Deploy website **success** on `main` after fixing a stale seed-file release check and an unbound `release` variable in `scripts/deploy-hostinger.sh`.
- Diagnostics: manual `DEPLOY_PROD_DIAGNOSTICS` workflow dispatched and **completed success** for the deployed commit.

---

## 3. Remaining issues / operator actions (honest)

1. **Shared MySQL cutover not executed.** No local PHP/MySQL runtime and no production DB credentials were available. Run on the target environment with a backup:
   `php shared-db/migrations/migrate-shared-db.php --dry-run` → real run → `--verify-only`, then set identical `SHARED_ADMIN_API_SECRET` (≥32 chars) and `SHARED_DB_ENABLED=true` in both `diagnostics.env` and NGO `.env.production`. Until then each site continues on its existing database and the new PHP bridges are dormant.
2. **Diagnostics production deployment is manual** by design (`DEPLOY_PROD_DIAGNOSTICS`); every Diagnostics `main` change requires that workflow dispatch. It was dispatched for the final verified release.
3. **Membership Google Form URL** still needs the owner-confirmed live form in `NEXT_PUBLIC_MEMBERSHIP_GOOGLE_FORM_URL`.
4. **NGO hero poster asset is a dark 4.9KB placeholder webp** (pre-existing source asset; the 13KB `hero-poster.jpg` is also low-detail). Replacing it with an authorised authentic photograph is a content task, not code.
5. **Lighthouse 90+ / CWV lab run** was not executed end-to-end in this session; structural checks (image dimensions, font self-hosting, no horizontal overflow, small CSS, static export) support the targets but they remain to be measured in PageSpeed Insights on the live domains.
6. **Authenticated admin flows, real donation/UPI verification, SMTP delivery and production RBAC handoff** were not click-tested against live services (requires staff credentials and a real payment). Code paths and CI PHP lint are in place.
7. The NGO working tree still contains the user's **~400 pre-existing uncommitted deletions** (`.agents/`, `.opencode/`, historical docs) and Diagnostics has a pre-existing modified `content/catalogue.snapshot.json` and untracked `HOSTINGER_DEPLOYMENT_KEYS.md`; these were intentionally never staged, committed or deleted.
8. Foundation → Diagnostics server-to-server integration (`/api/v1/integration/*`) returned **503** during earlier probing (integration key/config); the public catalogue fallback works and this is unrelated to the 403/nav/PWA work.

**No test was marked passed without the evidence above; untested areas are listed here rather than claimed.**
