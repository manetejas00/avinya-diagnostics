# Progress Log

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
