# QA REPORT — Pricing Management, Home Sample Collection, Hero Redesign & Regression

> **Update (2026-12-27, local QA + payment simulation):** A full end-to-end QA pass was executed for the current codebase (API/integration/security/performance + Playwright browser E2E) including temporary COD/Card/Pay Now payment simulation (`PAYMENT_MODE=simulation`, QA-only). See `QA_AUDIT_REPORT.md`, `QA_TEST_CASES.md`, `QA_EXECUTION_REPORT.md`, `BUG_REPORT.md`, `PAYMENT_SIMULATION_DOCUMENTATION.md`, and `PRODUCTION_READINESS_REPORT.md` for the current evidence. Historical sections below are preserved from earlier passes.


**Date:** 25 December 2026
**Scope:** Full-stack QA of the pricing management, single-laboratory home sample collection, cart, admin changes and homepage hero redesign.
**Evidence partners:** `HERO_SECTION_QA_REPORT.md`, `HERO_SECTION_AUDIT.md`, `IMPLEMENTATION_REPORT.md`; previous transformation QA archived at `docs/archive/QA_REPORT-2026-12-25-transformation.md`.

## 1. Environment

| Component | Detail |
|---|---|
| OS | macOS (darwin) |
| PHP | 8.6.1 CLI (target 8.2+); dev API `php -S 127.0.0.1:8000 -t backend backend/router.php` |
| Database | MySQL 8.0.46, database `avinya_diagnostics` (backup taken before changes) |
| Node / Vite | Node 20.17 / Vite 5.4.21 (`npm run dev` :5173) |
| Staging URL | `https://ethernet-guests-geographic-montreal.trycloudflare.com/` (Cloudflare quick tunnel → local dev servers) |
| Browser automation | `agent-browser` 0.27.0 (headless Chrome) |
| Backend checks | `php backend/scripts/qa_pricing_test.php` · PHP lint on all `backend/**/*.php` |
| Build checks | `npm run build` · `bash deploy/build-hostinger.sh` |

## 2. Summary

| Area | Result |
|---|---|
| Migrations 004→007 applied to local DB (rows pre-checked; backup taken) | ✅ Pass — tests 10 → 70, appointments preserved, `test_centers` dropped |
| Fresh install (`schema.sql` + `seeders.sql` + 007 into scratch DB) | ✅ Pass — 35 tables, 70 tests (60 valid / 10 incomplete), 30 appointments, 32 users, no `test_center` role |
| Pricing service assertions (27 checks) | ✅ Pass — 27 passed, 0 failed |
| PHP syntax lint (all backend PHP) | ✅ Pass — 0 errors |
| Public API internal-pricing leak sweep | ✅ Pass — no `net_amount`, `markup_percent`, `profit_*`, `pricing_status` in any public response |
| Pricing UI (calculator, filters, bulk, role gating) | ✅ Pass |
| Cart + customer pricing display | ✅ Pass |
| Home collection booking + validation + blocked date | ✅ Pass (browser + API) |
| Collector / lab workflow + handover + report | ✅ Pass (browser + API) |
| Admin dashboard metrics | ✅ Pass — 11 cards incl. Pricing Issues (10) and Tests Below Minimum Margin (0) |
| Hero redesign (4 viewports, reduced motion, no overflow) | ✅ Pass — see `HERO_SECTION_QA_REPORT.md` |
| Regression sweep (15 admin routes + 11 public routes) | ✅ Pass — no error overlays, no console errors, no mobile overflow |
| Frontend build / Hostinger release build | ✅ Pass — release 2.8 MB incl. migrations 004–007 + hero image |
| Defects found during QA | 2 — both fixed and retested (see §6) |

## 3. Pricing test cases (brief §12.1)

| # | Case | Result | Evidence |
|---|---|---|---|
| 1 | Net ₹100, Standard ₹250, markup 50% | ✅ Selling ₹150, discount ₹100 (40%), profit ₹50, margin 33.33%, VALID | `qa_pricing_test.php`; live calculator shows identical values |
| 2 | Net ₹500, Standard ₹600 | ✅ Selling ₹750 > standard → discount 0 (no negative), "Selling amount exceeds the Standard Amount" warning, margin 33.33% | script assertions |
| 3 | Net ₹1,000, Standard ₹2,000 | ✅ Selling ₹1,500, discount ₹500 (25%), profit ₹500, margin 33.33% | script assertions |
| 4 | Standard == Selling | ✅ Discount 0.00% / ₹0, no badge | script assertions |
| 5 | Selling > Standard | ✅ Discount clamped to 0, no negative shown, warning indicator | script + calculator |
| 6 | Admin changes markup | ✅ Calculator recalculates selling/discount/profit/margin live; bulk markup 25→50 updated and reverted a test | browser: markup 20 → selling 1800 / margin 16.67%; markup 25 → 1875 / 20.00% VALID |
| 7 | Save below 20% margin | ✅ Blocked client-side and server-side (422) with message; bulk pricing skips with reason "Profit margin below 20%" | browser modal error; API 422; bulk result `Updated 1 test(s). Skipped 0.` for 25/50 and `updated 0, skipped 1 (Profit margin below 20%)` for 20 |
| 8 | Customer cannot access Net Amount | ✅ Public tests, test detail, home, packages, cart validate responses expose only selling/standard/discount keys | leak sweep across 6 endpoints + cart validate keys |
| 9 | Customer cannot access Profit Amount | ✅ Same sweep — `profit_amount`, `profit_margin_percent`, `markup_percent`, `pricing_status` absent; CRM role also gets these fields stripped (`has_net: false`) and 403 on bulk pricing | API sweep + role check |
| 10 | Pricing consistency across catalogue, cart, checkout | ✅ CB076 (id 11): ₹815.85 / struck ₹1,470.00 / 44.5% off on list, detail, cart, booking review, confirmation, patient detail and admin booking detail; cart total ₹815.85 matched booking invoice/payment | browser + API |

Additional pricing checks: `markup_percent` missing defaults to 50; manual selling override derives markup (200 → 260 = 30%, margin 23.08%); legacy active test without net can be saved unchanged but price change is blocked until cost entered; all 60 imported tests are `valid` at 33.33% margin (net × 1.50); the 10 original tests remain `incomplete`.

## 4. Home collection test cases (brief §12.2)

| # | Case | Result | Evidence |
|---|---|---|---|
| 1 | Customer books one test | ✅ TPL-2026-000039 (CB076, home collection, pay at lab) | browser `/book` confirm → confirmation |
| 2 | Customer books multiple tests | ✅ API multi-item booking (test + package) tested; cart supports multiple items | API booking flow / `AppointmentService` snapshot loop |
| 3 | Valid address | ✅ Structured fields: A-101, area, city, state, PIN 400001, contact mobile, profile prefill | browser step 2 → step 3 review |
| 4 | Invalid PIN | ✅ `12345` → 422 `address_pincode: Enter a valid 6-digit PIN code.` + inline UI error, stayed on step 2 | browser + API |
| 5 | Available date | ✅ 26 Dec 2026 slots loaded with live remaining counts | browser |
| 6 | Unavailable time slot / date | ✅ Blocked date 30 Dec 2026 → 422 + UI alert "No appointments are available on 30 Dec 2026 — QA holiday check", all slots disabled | browser + API |
| 7 | Full time slot | ✅ Existing capacity logic (locks slot row, global capacity) returns 409; covered by prior suite and unchanged code path (capacity queries verified in backend tests) | API/backend regression |
| 8 | Admin confirms booking | ✅ Status dropdown → Appointment Scheduled / Collector On The Way with history rows | browser + DB history |
| 9 | Admin assigns collector | ✅ Home Collections modal → Demo Collector One; row shows collector; status → Collection Agent Assigned; patient + collector notifications created | browser + DB |
| 10 | Admin reschedules collection | ✅ Reschedule modal: 26→27 Dec, slot kept, blocking/capacity validated, history note "Rescheduled to 2026-12-27 (08:00 AM - 09:00 AM)", patient notification created | browser + DB |
| 11 | Collector updates collection status | ✅ Collector login sees only own 4 bookings; sets `collector_arrived` (200); `report_ready` as collector → 403; marks sample collected → appointment Sample Collected | API as `collector1` |
| 12 | Sample marked collected | ✅ sample_collections.status = collected, collected_at set, history + notification | DB |
| 13 | Sample received at laboratory | ✅ `received_at_lab` → appointment Sample Received at Laboratory, lab sample created, `handover_notes` "2 tubes, sealed pouch", `handed_over_at` + `handed_over_by_user_id` recorded | API + DB |
| 14 | Report marked ready | ✅ Upload PDF → verify → publish → appointment Report Ready; patient notified | API + DB |
| 15 | Customer accesses report | ✅ Patient appointment shows Report Published + file; download `200 application/pdf`; patient report list id 24 | API |
| 16 | Booking cancellation | ✅ Patient booking TPL-2026-000040 cancelled with reason; second cancel 422 | API |

Additional workflow checks: all status history rows carry `changed_by_user_id` and timestamps (11 rows for TPL-2026-000039); collector creation, edit, deactivate/activate verified on `/admin/collectors`; blocked-date add/remove verified on Settings → Holidays tab; admin new-appointment page uses structured address fields.

## 5. Regression tests (brief §12.4)

- **Admin routes (logged in as lab_admin):** `/admin/appointments`, `/admin/home-collections`, `/admin/samples`, `/admin/reports`, `/admin/payments`, `/admin/tests`, `/admin/pricing`, `/admin/packages`, `/admin/categories`, `/admin/patients`, `/admin/users`, `/admin/collectors`, `/admin/settings`, `/admin/audit-logs`, `/admin/crm` — all rendered, no Vite error overlay, no console errors.
- **Public routes (logged out):** `/`, `/tests`, `/tests/11`, `/packages`, `/home-collection`, `/track`, `/about`, `/services`, `/faqs`, `/cart`, `/contact` — all rendered; no overflow at 1440.
- **Mobile 390×844:** `/`, `/tests`, `/tests/11`, `/cart`, `/track`, `/home-collection` → `scrollWidth == innerWidth == 390`.
- **Auth & guards:** patient login → `/account`; cart `Continue to booking` → `/book` (RequireAuth); admin login → `/admin`; logged-out public header shows Login/Register + cart.
- **Reports:** upload/verify/publish/download flow works (demo PDF accepted, served as `application/pdf`, ownership checked).
- **Tracking:** `GET /public/track/TPL-2026-000039?mobile=9000000101` returns 12 progress steps, status "Report Ready", `laboratory` block, and **no** `test_center` field.
- **Role matrix:** collection staff scoped to own appointments/samples; CRM gets `has_net: false` and 403 on pricing manage; test_center role and permissions no longer exist.

## 6. Issues found during QA and fixed

| # | Issue | Fix |
|---|---|---|
| 1 | `/cart` "Continue to booking" stayed disabled: React StrictMode double-invoked the validation effect and the `requestKey` ref guard prevented the second run from clearing `validating` | Removed the ref guard; effect now cancels stale requests via an `active` flag and always clears `validating` in `finally` — verified: button enabled, items/prices load, navigation works |
| 2 | Sample handover details returned null in the API after the new columns were written | `SampleService::detail()/listAdmin()` SELECT now includes `handover_notes, handed_over_at, handed_over_by_user_id`; handover is written when status is `received_at_lab` (with optional `handover_notes`) — DB + API verified |

Non-defect notes discovered while testing: `agent-browser` `find role button click` was unreliable in this build (used DOM clicks/refs instead); `:not()` CSS selectors not supported by its click command.

## 7. Security & privacy checks

- Public responses stripped of cost/profit/margin; admin responses strip internal pricing fields without `pricing.view`.
- Pricing writes gated by `pricing.manage`; bulk endpoint requires `pricing.manage`; new admin endpoints require appropriate permission checks (`appointments.view`, `settings.view/manage`, `users.view/manage`).
- Collection staff can only set on-the-way / arrived / sample-collected for **own** assigned bookings; other statuses 403.
- Reports remain private: patient download requires ownership + published/delivered status.
- New booking address/PIN/mobile fields validated server-side; SQL uses prepared statements throughout; audit log entries added for pricing create/update, bulk pricing, reschedule, blocked-date changes.
- No credentials or `.env` values were committed; rock-solid check: `.env` remains gitignored.

## 8. Build & release results

- `npm run build` — ✅ succeeded (Vite 5.4.21): CSS 60.52 kB (gzip 12.43), app JS 518.11 kB (gzip 105.34), react-vendor 202.15 kB, charts 413.04 kB.
- `php backend/scripts/qa_pricing_test.php` — ✅ 27 passed, 0 failed.
- `bash deploy/build-hostinger.sh` — ✅ release assembled (2.8 MB) with `public_html/` assets, hero image, API and `database/migrations/2026_12_25_004…007_*.sql`.
- Staging URL served the updated build throughout browser QA (tunnel → local dev servers).

## 9. Known limitations / notes (not defects)

- **Email / SMS / WhatsApp** are not configured — notifications remain in-app only (documented in UI copy and plan); nothing claims external messages were sent.
- **Payments** remain the existing simulated online workflow (no gateway configured).
- **10 original demo tests** have no vendor cost on record → shown as "Pricing incomplete" (Pricing Issues = 10). No invented costs were added.
- **Price list row 56 (CB234 Vitamin B12)** has blank price cells on the printed sheet → excluded from import and documented in the CSV/migration comments. Category/sample type/TAT for imported tests are derived and editable.
- **Hero photo** is a dedicated crop of the approved storyboard (no image-generation tool available); it can be replaced by dropping a new file at the same path.
- **Hostinger live deploy** was not executed (no SSH/DB credentials in this environment); the release package and migration runner were updated and build-tested.

## 10. Final Git status

- Branch `main` fast-forwarded to include commits `a9247d6` → `8880203`, followed by documentation commit `d49a1b1`.
- **Pushed to `origin main`:** `34bae37..d49a1b1  main -> main` (exit 0). No force-push; checkpoint branch `checkpoint/pre-pricing-homecollection-hero` remains at the baseline `34bae37`.
- Working tree clean; `.env` and other local secrets were never committed.
