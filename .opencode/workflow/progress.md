# Progress Log

## 2027-01-02 — enquiry-updates
- Implemented price-free numbered enquiry messages, visible removable selections, orange enquiry variants, qualified GST labels and Maharashtra/Goa availability copy. Validation and independent review pending.

Initialized 2026-12-24T17:46:55Z.

## Milestones
- [x] Verified OpenCode V2 configuration format from official docs (`opencode.ai/docs/agents`, `/config`, `/skills`).
- [x] Created parent agent, 28 department leads, 252 specialist agents, 6 custom skills, and workflow registers.
- [x] Installed master prompt as discoverable skill `website-master-prompt` and full 281-agent organization.
- [x] Verified 281/281 agent frontmatter files with 0 defects; parallel QA subagents tested in this workspace.
- [x] Final multi-agent acceptance checklist updated in `docs/agent-system/verification-procedures.md`.
- [x] Installed the full 37-skill project/vendor library in `.opencode/skills/` (35 shared skills + `avinya-brand-governance` + `website-master-prompt`) and mirrored normalized copies into `.commandcode/skills/` for Command Code project discovery; validated all 37 names/descriptions against the Agent Skills spec.
- [x] 2026-12-27: Deployed the real Avinya Diagnostics React/Core PHP website to the verified diagnostics-only Hostinger root. Verified HTTPS homepage, API health, 60-test catalogue, deep links and source access denials in curl and OpenCode Browser. See `PRODUCTION_QA_REPORT.md`.
- [ ] 2026-12-27: Full production acceptance remains blocked on approved booking slots/admin provisioning and transactional QA; old browser caches may require hard refresh.
- [x] 2026-12-27: Removed simulated online payment from patient/staff booking UI and blocked `online` in production booking/payment services. Verified live bundle, PHP lint and 422 service guards; no real payment gateway is configured.
- [x] 2026-12-27: Improved and deployed public mobile navigation; local Playwright checked 320–1280px and keyboard interactions, independent accessibility review found no CRITICAL/HIGH issue, live OpenCode Browser screenshot confirmed menu and hosted JS/CSS returned HTTP 200.
- [x] 2026-12-27: Audited all website images: every static src resolves in public/, no empty alt remains, intrinsic width/height corrected (IllustrativeImage 966x543, logo 512x512, hero 1145x827), invoice/receipt logo alts set; rebuilt with SITE_URL and redeployed; live page image attributes verified.
- [x] 2026-12-27: Removed the Lab Visit collection method everywhere (user decision: only home visit is available). Booking UIs (public BookAppointmentPage, admin AdminAppointmentNewPage, admin reschedule select) now default to and offer only Home sample collection; backend collection_method validation restricted to `home_collection`; Constants label map, schema enum and seeders cleaned; live DB column altered and migrated; stale "Lab visit only" labels changed to "Home visit unavailable"; copy strings updated.
- [x] 2026-12-27: Booking summary (step 3 review) now shows Subtotal, Discount (amount and %) and Total calculated from cart items (per item discount = discount_amount when available, else max(0, standard_amount - price)); backend invoice INSERT rewritten to compute subtotal, discount and total from appointment items (was malformed with hardcoded 0 discount) so invoice Subtotal/Discount/Total rows show the discount.
- [x] 2026-12-27: Fixed blank live homepage caused by top-level `useEffect`/`useState` in `src/main.jsx` (React invalid hook call). Replaced with a proper `ScrollRestoration` component inside BrowserRouter (per-history-entry scroll save/restore, restored v7 router future flags); rebuilt with SITE_URL (`index-BNXGo5YV.js`), redeployed index.html + new hashed vendor chunks and removed stale assets; verified live with browser: homepage and public routes render with zero console errors.
- [x] 2026-12-27: Restored home sample collection and verified the booking flow. Root cause of "Home sample collection is currently unavailable.": live `laboratory_settings` had no `home_collection_enabled` row and `SettingsService` coerced missing to false; fixed service default (missing/blank → enabled, `0` → disabled), inserted the setting + charge + daily capacity in live DB, seeded six default time slots (08:00–12:00, 17:00–19:00) since live DB had none. Also fixed booking/invoice pricing (removed `Number.EPSITION` NaN typo; Subtotal = sum(standard ?? price), Discount = standard − price, Total = Subtotal − Discount = payable sum(price); invoice line amounts use standard amount; corrected inverted unavailable copy; added no-slots notice). Evidence: local E2E API 14/14 checks, local browser UI flow through confirmation + invoice modal, live `/api/public/meta` home_collection_enabled=true, live `/api/public/time-slots` 6 slots, live browser `/book` (signed-in patient) shows enabled Home sample collection radio, 6 slots, Subtotal/Discount/Total correct, 0 console errors. Rebuilt + deployed `index-DmhIZjAK.js`, index.html and API tree.

## 2026-12-27 — Multi-partner platform audit phase
- [x] Reconciled current repository architecture: React/Vite + Core PHP/PDO + MySQL; no Laravel rewrite.
- [x] Created current repository audit, architecture, database, partner integration, and phased implementation reports.
- [x] Confirmed no live database read/write or deployment occurred during this audit phase.
- [ ] Independent factual review and local build verification are in progress.
- [ ] Public partner pages, branding/logo use, typed eye/insurance workflows, clinical cancer content, and contact-number change remain blocked pending confirmation/authorization.
- Previously unresolved contact conflict is resolved by explicit owner approval for 7447441116. Neutral third-party link-out is approved; provider service mapping, partnership claims and Foundation association remain excluded pending written governance/provider evidence.

## 2026-12-27 — Audit, neutral links and contact update
- [x] Independent partner/brand lead review completed; neutral link-out-only guidance accepted.
- [x] Independent factual review completed; resolved the public Suburban affiliation wording issue and removed `ngo` from proposed partner schema categories.
- [x] User explicitly approved `7447441116` for Avinya Diagnostics. Updated canonical frontend contact, SEO/JSON-LD, contact/appointment UI, llms, seed default, active brand instructions and source-of-truth documentation.
- [x] Replaced the homepage partner logo marquee and “Tests done by Suburban Diagnostics” copy with three external text links and a clear non-affiliation/non-service disclaimer; Foundation remains excluded.
- [x] Added additive conditional migration `database/migrations/2026_12_27_015_contact_phone.sql`; **not executed**.
- [x] Parent local `npm run build` passed (2312 modules); known chunk-size warning remains (576.31 kB main JS, 425.18 kB charts).
- [ ] Independent frontend review pending. No browser verification, DB migration or deployment performed.
- [x] Local preview browser snapshot (localhost:4173, built assets) exposed exactly three neutral external links (Suburban Diagnostics, Dr Agarwal Virar, AVC Dhanam), each target=_blank with rel=noopener noreferrer and visible non-affiliation/non-service disclaimer; 0 console errors. A DB-driven contact in the rendered preview still displayed the previous number, as expected because migration 015 has not been run. No browser screenshot was retained (full page transfer exceeded capture limit; element capture was blank).
- [x] Independent frontend-code-reviewer approved the neutral links, accessible focus treatment and conditional contact-migration logic; it flagged a temporary Cloudflare SEO fallback. Parent replaced that fallback in `src/lib/seo.js`, `vite.config.js`, and `scripts/generate-seo.mjs`; follow-up independent review confirmed the source fix. Parent separately validated no-env build output and JSON-LD.
- [ ] Public deployment and DB migration remain explicitly unperformed; no go-live claim. The dynamic public phone can remain old until the owner separately authorizes release/migration.

## 2026-12-27 — Eye procedure workflow intake
- Owner confirmed the eight service rows from the supplied image use DEL subsidy × 1.5 for all patients, and requests must stay pending until provider confirmation of procedure, eye, date, availability and final price.
- Ignore/exclude the image’s patient name, Aadhaar/card identifiers and contact information from app, database, fixtures and docs. Only the eight service labels and price columns are relevant.
- Existing lab cart/checkout is coupled to sample collection, invoices, payment and lab sample operations; eye procedures must not be inserted as ordinary lab tests or create lab processing records.
- Read-only data design, backend architecture review and QA plan are in progress; implementation waits on the contract. No code or database changes for the eye workflow yet.
- Owner resolved remaining pricing/workflow questions: subsidy ×1.5 applies to all; one eye only OD or OS (no bilateral); provider-supplied final details must be accepted by the patient before confirmed. No payment is part of this request flow. Owner confirmed the printed list remains current/approved despite its 2025 card date.
- [x] Added `EYE_CARE_WORKFLOW_SPEC.md` with PII-free rows, exact patient estimates and release gates.
- [x] Database architect, backend director, and QA director submitted read-only contract/test recommendations.
- [ ] Backend and frontend implementers are active on separate, explicitly owned files; independent security/frontend review and actual tests remain pending.
- [x] Frontend director reviewed the request-flow boundary and accessibility/copy requirements. Parent found follow-up integration gaps (admin provider response, nested `<main>`, SEO metadata) and assigned corrections to the frontend owner.
- Parent code review of first backend pass found a foreign-key-width mismatch (`patients.id` is `INT UNSIGNED`), missing production catalog/permission inserts, response-field/status mismatch, incomplete quote snapshots/cancel workflow, and update/idempotency validation issues. API owner has received explicit correction request; first-pass PHP lint is not final acceptance.
- [x] Frontend follow-up added admin provider-response entry (confirmed/declined), patient accept gating, public SEO metadata, and fixed nested main/active form values. FE local build passed; no browser test. API contract still requires final reconciliation; no cancellation control is present in the first UI pass.
- Security review agent reported BLOCKED because the API correction completion report is not yet available; parent will reassign once the backend owner completes.
- [x] Security reviewer completed read-only review: MEDIUM idempotent retry after catalogue deactivation and LOW malformed route ID casting; API implementer corrected both, lint and diff checks passed. Other inspected security/privacy boundaries were clean by source review; no DB runtime test.
- [x] Frontend independent review found accessible form labeling, incomplete provider-data explanation, local date minimum and empty-catalogue state issues; frontend implementer addressed them and rebuilt.
- [x] Parent verification: PHP lint (controller/service/routes), `git diff --check`, workflow JSON validation and production `npm run build` pass; Vite still warns about a 595.57 kB JS chunk.
- [x] Browser opened `/eye-care`; page layout, text, footer, headings, links and fallback state rendered. Screenshot captured at `/Users/tejasmane/.cache/opencode/browser-exports/2d482610c0019G9V0GpD6wuRyK/6acf0ef9-c396-4b4c-ba14-255b6e5bbb6d/0/screenshot.png` (browser tool returned a server-local capture; exact current path: `/Users/tejasmane/.cache/opencode/browser-exports/2d482610fcb55f7a243fa764a3e7e82fc5c7f9f486ccdd281f849b270d72110d/6acf0ef9-c396-4b4c-ba14-255b6e5bbb6d/0/screenshot.png`). Catalogue API request returned HTTP 500 with generic database error because schema is unapplied/database not available. No migration was run.
- [ ] Remaining: test pricing/persistence/auth/IDOR/no-side-effects and patient/admin interactions on a disposable authorized QA database; perform real mobile/keyboard browser verification. No live migration or deployment authorization.

- External sites section updated to a neutral looping carousel: “External websites” / “Independent websites”; visible disclaimer removed per user request, no “partner” claim. Existing Suburban logo asset is used; other destinations remain text wordmarks because no approved logo assets/partner authorization were provided.
- Motion review flagged absence of a direct pause control and touch scrolling. Added an accessible Pause/Resume button, hover/focus pause, and static horizontal-scroll fallback for reduced-motion and coarse-pointer devices. Independent source review found no seamless-loop math issue.
- Browser verified pause/resume state and that `animation-play-state` becomes paused; verified the disclaimer is absent. Browser QA also exposed a stale API-provided phone on homepage; source now uses only the approved `BRAND.phone` and brand social URLs. Browser confirmed 7447441116 and no stale number. Build/diff checks pass; final screenshot after latest changes is still pending due the homepage data request not resolving in the latest reload.
- Carousel final parent check: `npm run build` and `git diff --check` pass; browser accessibility snapshot confirms neutral external-site wording, all three links, no disclaimer, verified phone, and pause/resume button state. Final carousel screenshot capture returned a blank image due browser capture behavior; this is not claimed as visual screenshot evidence. Motion/reduced-motion/coarse-pointer CSS paths were source-reviewed; no physical device emulation performed.

- Owner confirmed the intended replacement number is 7447441116 (not the typo 744744116). Public Home and Contact pages now use the approved brand constant; admin Settings displays it; the FAQ seed migration and browser QA expectations were updated. Current guidance reports were corrected. Historical browser snapshot artifacts remain unchanged as historical evidence. `node --check tests/qa/browser-e2e.mjs`, `npm run build`, `git diff --check`, and browser `/contact` snapshot passed; browser confirmed 7447441116 and absence of old phone. The full DB-writing QA harness was not run. Existing migration `2026_12_27_015_contact_phone.sql` remains unapplied; no live DB/deployment action occurred.

- User asked for a visual polish and logos for the three external websites. Replaced uneven/overflowing link tiles with uniform logo cards, centered logos/captions, a slower loop, explicit Pause/Resume, and mobile/reduced-motion horizontal-scroll fallback. Fixed the missing `.sr-only` style issue by using semantic link labels.
- Added official-site assets: Suburban Diagnostics WebP, Dr Agarwals SVG, and AVC Dhanam official-site JPG with a whitespace-trimmed display copy; documented source URLs and rights caveat in `public/images/partners/README.md`. Neutral wording stays “External websites / Independent websites”; no partnership claim.
- Independent motion review findings addressed (scroll snap, intrinsic dimensions, inset focus outline). Asset reviewer says official provenance is documented but reuse permissions were not established; this is an open publication risk, not a legal conclusion.
- Final checks: production build passed (large chunk warning remains), `git diff --check` passed, workflow JSON valid. Browser verified all three logos load, cards have consistent 178px height, no horizontal page overflow, and neutral labels. Screenshot: `/Users/tejasmane/.cache/opencode/browser-exports/2d482610fcb55f7a243fa764a3e7e82fc5c7f9f486ccdd281f849b270d72110d/413edb0d-20e3-4a6d-89ad-8e10a37b881b/0/screenshot.jpg`. No deployment or partner assertion.

## 2026-12-27 — Partner relabel and eye-feature removal

- Owner authorized identifying the listed companies as partners and asked to remove the carousel pause control. Homepage now labels the section “Our partners,” keeps official-site logo assets and external links, and has no pause/resume button. Dr Agarwal’s Eye Hospital remains in the partner carousel; it is not a public eye-care service.
- Owner requested complete eye-procedure feature removal. Removed public/patient/admin UI and route registrations, API routes/controller/service, schema tables, seeder permissions/procedure rows, feature CSS, spec document, and planned migration source.
- **Database state unknown:** no database was connected, inspected, migrated, or altered. Deleting the planned migration file does not establish whether it had been applied elsewhere. If an environment already has these tables/permissions, a separately reviewed and authorized DB cleanup is required.
- Current source/static checks and browser verification are in progress; no deployment performed.

- Verification complete: `npm run build` passed (existing >500 kB JS chunk advisory remains); `git diff --check` passed; PHP lint passed for every `backend/**/*.php`; task/assignment JSON validated. Searches found no eye-feature route/code/schema strings in `src`, `backend`, `database`, or `dist`, and no pause/resume UI. Browser: homepage heading “Our partners”; all three logos loaded; no pause controls; no horizontal page overflow or console errors; direct `/eye-care` renders the 404 page. Screenshot of partner carousel: `/Users/tejasmane/.cache/opencode/browser-exports/2d482610fcb55f7a243fa764a3e7e82fc5c7f9f486ccdd281f849b270d72110d/9f378374-b9d2-4f23-a0a8-7078591bfa45/0/screenshot.jpg`.
- No live DB access, migration, cleanup, or deployment. Source migration file was removed at owner request, but actual database migration/table state is unknown.

## 2026-12-27 — Unpublished package draft

- Created `CANCER_COMPREHENSIVE_PACKAGE_DRAFT.md` and manual migration `2026_12_27_017_unpriced_package_drafts.sql` for a neutral internal draft bundle built from existing catalogue codes. Name is “Draft test bundle — clinician review required”; status is `draft`; no package price or turnaround is set; no public exposure/bookability is intended.
- Candidate codes: PR161, CB071, CB106, PR038, PR131, PR130, CB118, PR148, CB092, CB371, CB235. Package description explicitly says this is not a validated cancer screening or diagnostic package. Separate PAP/PSA and specimen-based biopsy items are documented for clinician review rather than being silently duplicated/included.
- Admin package UI now supports draft status/blank values; backend validates price/turnaround before non-draft status and protects public/cart/booking/CRM paths from active records missing those fields. QA scenario covers 404 while draft, rejection of null/zero activation, and public visibility only after explicit activation.
- Verification: build, all PHP lint, QA test JS syntax, workflow JSON and diff check pass. The SQL migration and QA scenario were not executed; no database was inspected or modified. Local API returned 60 tests, not a production catalog confirmation. Clinical approval is still outstanding.

- Independent follow-up reviews resolved the activation-price issue and confirmed public/cart/booking/CRM non-NULL guards. Migration precondition/ledger only records after all 11 active candidate codes are present; header now states one-time/manual and warns against blind re-run. It has not been executed.

## 2026-12-27 — Package 50% markup formula

- Implemented package pricing as sum of selected active tests’ current catalogue prices × 1.5 (50% markup, not 50% margin), rounded to cents. Admin price display is derived/read-only and shows the formula plus live base/price; non-draft saves require valid selected tests, positive calculated price and turnaround. Draft packages remain unpriced.
- Backend independently calculates and checks submitted price for create/update; mismatches are rejected with a field error. QA cases now cover wrong-price create/update, valid `180 × 1.5 = 270`, and draft activation formula.
- Verification: `npm run build`, all PHP lint, QA JS syntax, workflow JSON validation, and `git diff --check` passed. Database-backed QA not run. Build retains existing >500 kB chunk warning.

- Final source review follow-up: UI duplicate-price-error issue corrected; turnaround and price errors are associated accessibly; UI labels formula as a preview and states server recalculation/validation. Backend review verified server formula enforcement and partial-update recalculation. QA suite additionally checks metadata-only update and a multi-test sum when another active priced test is available. DB-backed test suite remains unrun.

## 2026-12-27 — Hostinger database connection reference

- Created `HOSTINGER_DATABASE_CONNECTION.md` from the Hostinger Databases page for the Diagnostics site. It records the displayed Diagnostics DB/user, assigned state, approximate size and external connections Off; it explicitly excludes the separate NGO staging DB. No password or token is included.
- Host and port, grants, and live table contents were not visible/verified. phpMyAdmin did not open through the in-app browser. No SQL or DB writes were made. `git diff --check` passed.

## 2026-12-28 — Production phone correction

- Updated the Hostinger Diagnostics DB using migration `2026_12_27_015_contact_phone.sql`; pre-state read-only check showed the legacy phone and migration absent. Post-state query verified `contact_phone=7447441116`, zero stale FAQ rows, and migration marker present.
- The old served JS bundle hardcoded the prior number, so built a narrowly scoped replacement bundle (`index-contact-1a9d54f76a4e.js`) changing only five visible phone literals and two `tel:` targets. Uploaded it to the Diagnostics-only `/public_html/diagnostics/assets/` folder, then replaced only that folder’s `index.html`; the Foundation parent site was not touched. Hostinger showed the latest hosting backup at `2026-12-27 16:16`.
- Live browser verification: `/contact` and homepage display `7447441116`; all phone links use `tel:7447441116`; no legacy number appears in rendered pages or fetched hotfix bundle; console errors = 0. No user rows, demo seed data, or unrelated app code were changed.

## 2026-12-28 — Privileged-account seeder request

- Intake: owner asks for an insert/update seeder workflow. Research assignments opened for auth flow, secure design, QA cases, and backend-lead review. Existing demo `database/seeders.sql` must remain separate and never be run for production admins.
- Live account identities were not supplied, so this project update will provide a reusable safe mechanism only; no new live users will be inserted by this work.
- Implemented `backend/scripts/seed_admin_users.php`, a separate CLI-only, dry-run-default tool with exact database-name confirmation for apply, owner-only JSON input outside the repo/web root, restricted admin roles, conservative same-role account updates, explicit password rotation with token revocation, transaction-time revalidation/row locks, audit writes, and a non-demo active Super Admin invariant. `database/seeders.sql` was not changed.
- Documented the protected input/commands and confirmed release packaging excludes `backend/scripts`; Hostinger use requires a verified private SSH/CLI path and has not been tested.
- Independent source-level security review approved the code with no CRITICAL/HIGH findings; backend lead recommended conditional parent approval. QA added `tests/qa/seed-admin-users.php`; lint passed and all 22 no-DB CLI/input regression cases passed before bootstrap. Actual database dry-run/write, concurrency behavior, and Hostinger execution remain untested; no production DB rows were changed.

## 2026-12-28 — One-time Super Admin bootstrap route and UI

- Added `POST /api/auth/bootstrap-super-admin` and standalone `/setup/super-admin`. The setup endpoint requires a server-only `ADMIN_BOOTSTRAP_SECRET`, rate limits by IP, locks the `super_admin` role inside a transaction, creates only a new Super Admin if no active non-demo/non-deleted one exists, rejects any email collision, bcrypt-hashes the password, and writes a required audit record atomically. It does not create a session or expose a generic table editor.
- Added a blank non-secret `ADMIN_BOOTSTRAP_SECRET` entry to `.env.example` and documented private environment setup/removal, HTTPS, the one-time guard, and recovery limitations in `HOSTINGER_DEPLOYMENT.md`. Existing user CRUD remains permission-gated.
- `php -l` passed for backend files and the new QA script; `npm run build` passed with the existing large-chunk warning; 11 static no-DB regression checks passed. Independent source security review found no CRITICAL/HIGH defects.
- **Not verified:** browser interaction, real HTTP behavior, DB/transaction/concurrency path, production DB engine, Hostinger CLI/runtime, secret provisioning, or deployment. No production user, DB, file, or environment was changed.
- Pushed commit `f9fa2c3` to `origin/feature/super-admin-bootstrap`. Did not push `main` (its GitHub workflow may run staging); no production deploy exists in the inspected workflow. The live setup URL is therefore not active yet. Internal operational DB reference and production QA report edits were deliberately not included in this push.

## 2026-12-28 — Live packages request

- Read-only live `GET /api/public/packages` returned HTTP 200 with an empty `data` array.
- Existing five packages in `database/seeders.sql` are explicitly marked fictional demo content/prices; migration `2026_12_27_017_unpriced_package_drafts.sql` is explicitly an internal clinician-review draft, not public/bookable.
- No package seed data was inserted. Awaiting owner-approved package names, included active test codes, price, turnaround, and collection availability, plus verified backup/apply path. Do not run generic demo seeders on production.
- Owner requested a cancer-focused package using supplied data and a 10% reduction from included test selling-price total, then attested qualified-clinician approval (no proof requested). Implemented server/UI ×0.90 validation, a package-only CLI seeder (dry-run default, exact DB-name apply guard, refuses conflicting existing slug), and 12 no-DB regression checks. Live test prices PR161/CB071/CB106 total ₹1,373.25; proposed rounded price ₹1,235.93. PHP lint, no-DB QA, build, and diff check pass. Public packages API still returns zero; no production database changes occurred. Verified production backup/target/apply path remains pending.
