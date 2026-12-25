# FUNCTIONALITY AUDIT — Website, Cart, Checkout and Admin

**Date:** 25 December 2026
**Method:** `agent-browser` 0.27.0 (headless Chrome) against the staging URL `https://ethernet-guests-geographic-montreal.trycloudflare.com/` (tunnel → local Vite + PHP API + `avinya_diagnostics` DB), plus read-only API checks.
**Mode:** Non-mutating. Pages opened, forms/validation exercised, modals opened and cancelled — **no booking submitted, nothing saved, nothing edited, nothing deleted**. Write-path flows are cited from the prior `QA_REPORT.md` (same build, 25 Dec 2026).
**Evidence:** screenshots `docs/qa/audit-2026-12-25/01-home-desktop.png` … `09-admin-home-collections.png`; DB before/after snapshots identical for business tables.
**Console errors observed:** **0** across every page visited. **Vite error overlay observed:** **0**.

## 1. Public website (desktop 1440×900)

| Page / Feature | Result | Evidence |
|---|---|---|
| `/` homepage + hero | **Working** — H1 "Quality Diagnostics. Right at Your Doorstep.", hero image loaded (natural width 1145), "Book a Test" → `/book`, "Explore Tests" → `/tests`, 5 popular test cards, 9 nav links | `01-home-desktop.png` |
| Header navigation & cart icon | **Working** — all nav links render; cart link present, count badge updates client-side | home + `/tests` |
| `/tests` catalogue | **Working** — 70 tests found, 9 cards/page, pagination 1…8, 8 categories + "All categories", 4 sort options | `02-tests-desktop.png` |
| `/tests?search=CB076` | **Working** — 1 result; card shows ₹815.85, struck ₹1,470.00, "44.5% off" | DOM + API |
| `/tests/11` detail | **Working** — name, selling/standard/discount, "Add to cart", "Book this test" → `/book?test=11` | DOM |
| `/packages`, `/packages/1` | **Working (content flagged)** — pages render; package contents are the 5 demo packages built on legacy demo tests (see §4) | DOM |
| `/home-collection` | **Working** — renders; eligibility list from `/public/tests?home_collection=1` | DOM |
| `/track` | **Working** — empty submit shows validation "Please enter your appointment ID." (no lookup performed) | DOM |
| `/about`, `/services`, `/faqs`, `/contact` | **Working** — render, no console errors; contact form present | DOM |
| `/login`, `/register` | **Working** — forms render; patient & admin sign-in succeeds → `/account` / `/admin` | DOM |
| `/cart` (empty) | **Working** — empty-state card; header cart icon present | DOM |
| `/cart` (client-side item) | **Working** — localStorage add → 1 item with ₹815.85 / struck ₹1,470.00 / 44.5% off / total ₹815.85; "Continue to booking" enabled; localStorage cleared afterwards (no DB write) | DOM |
| `/book` guard + wizard | **Working** — patient session: step 1 lists 1 item → step 2 renders date, collection-method radios (lab visit / home sample collection), 6 slot buttons, structured address form; **not submitted** (no booking created) | `06-book-step2.png` |

## 2. Mobile (390×844)

| Pages | Result |
|---|---|
| `/`, `/tests`, `/tests/11`, `/cart`, `/track`, `/home-collection`, `/login`, `/packages` | **Working** — `scrollWidth == innerWidth == 390` on every page (no horizontal overflow), no error overlay | `03-home-mobile.png`, `04-tests-mobile.png` |

## 3. Patient account (signed in as seeded patient)

| Page | Result |
|---|---|
| `/account` overview | **Working** — "Welcome, Demo", 9 stat/summary panels |
| `/account/appointments` | **Working** — appointment list renders (8 rows) |
| `/account/appointments/40` (TPL-2026-000039) | **Working** — booking detail renders incl. tracker, report link, pricing, structured address; `05-account-appointment-detail.png` |
| `/account/reports`, `/account/invoices`, `/account/notifications`, `/account/profile`, `/account/family` | **Working** — pages render (invoices 16 rows; others empty-state as per this seeded patient) |

## 4. Admin area (signed in as `lab_admin@demo.avinya.test`)

| Page / Feature | Result | Evidence |
|---|---|---|
| `/admin` dashboard | **Working** — 11 cards: Total Tests 70, Total Bookings, Today's Bookings, Upcoming Home Collections, Pending Collections, Completed Collections, Samples Received, Reports Ready, Total Revenue, Pricing Issues 10, Tests Below Minimum Margin 0; 7 secondary tiles | `07-admin-dashboard.png` |
| Sidebar | **Working** — Dashboard, Appointments, Home Collections, Sample Collections, Reports, Payments & Invoices, CRM group, Lab Tests, Pricing, Packages, Categories, Patients, Sample Collectors, Staff & Users, Settings & Slots, FAQs, Contact Messages, Audit Logs (no Test Centers) | DOM |
| `/admin/tests` | **Working** — 15 rows/page, columns Test, Category, Sample type, Selling price, Margin, Pricing, Turnaround, Home collection, Status; New/Edit/Delete buttons; opened **Edit test** → pricing calculator loaded with Net 1500, Standard 3500, Markup 50, Selling 2250, pill "VALID"; closed via Cancel (not saved) | DOM |
| `/admin/pricing` | **Working** — pricing report rows: Net, Standard, Selling, Discount %, Profit, Margin, Status; filters, sort, bulk bar, Edit pricing modal | `08-admin-pricing.png` |
| `/admin/home-collections` | **Working** — table columns Booking ID, Customer, Address, Tests, Collection Date, Time Slot, Collector, Payment, Booking Status; filters + assign modal available | `09-admin-home-collections.png` |
| `/admin/collectors` | **Working** — 5 active collectors with stats and actions | DOM |
| `/admin/settings` | **Working** — 3 tabs (Laboratory settings, Time slots, Holidays & unavailable dates); hours/report-contact fields present; holidays tab renders | DOM |
| `/admin/appointments`, `/admin/samples`, `/admin/reports`, `/admin/payments`, `/admin/crm`, `/admin/users`, `/admin/packages`, `/admin/categories`, `/admin/patients`, `/admin/faqs`, `/admin/contact-messages`, `/admin/audit-logs`, `/admin/appointments/40` | **Working** — all rendered (verified in the immediately preceding full regression sweep on the same build; no error overlay/console errors then or now) | `QA_REPORT.md` §5 |

## 5. Broken / incomplete / missing classification

### Broken (observed during this audit)
- **None.**

### Incomplete (present but content needs business input/cleanup)
1. **Legacy demo tests still in the live catalogue** — 10 tests (HEM-001…SER-001, ₹350–₹1,100) shown to customers on `/tests` with `pricing_status = incomplete`; not part of the supplied real list; duplicate names for Lipid Profile / LFT / KFT. *(Approval item.)*
2. **Demo packages** — 5 packages (₹1,299–₹3,499) built solely on those legacy tests; not sourced from the supplied list. *(Approval item.)*
3. **Imported test content** — 60 real tests have empty descriptions and preparation instructions; category, sample type, turnaround time and the "home collection not available" flag on 6 histopathology/cytology tests were derived during import (not from the sheet). *(Approval item.)*
4. **CB234 Vitamin B12** — on the supplied list but blank-priced on the sheet; missing from the catalogue until real Net/Standard are supplied. *(Approval item.)*
5. **Laboratory settings** — `lab_address`, `lab_email`, `lab_operating_hours`, `report_contact_info` are blank; `report_note` still carries the demo wording ("Demo report generated for development and QA…"). Fill before launch.
6. **Public homepage "packages" section** — shows the demo packages (same as #2).

### Missing (not implemented / not configured — reported honestly)
1. **Real payment gateway** — Online Payment is simulated (`SIM-` reference, clearly labelled in UI and API notes); no Razorpay/Stripe credentials or webhooks. Cash / Pay at Lab / simulated Online exist.
2. **External notifications** — email / SMS / WhatsApp are **not configured**; notifications are in-app only (`notifications` table; 59 rows).
3. **Automated test framework** — no PHPUnit/Pest/Vitest/Playwright suite; test coverage is `backend/scripts/qa_pricing_test.php` (27 formula checks) + manual/browser QA reports.
4. **Hostinger production deployment** — release package builds and migration runner is ready, but no Hostinger account/deploy has been executed from this environment.

## 6. Not re-executed in this audit (to avoid mutating live data)

Booking creation, admin status changes, collector assignment, reschedule, sample receive/handover, report upload/verify/publish, payment updates, settings save, test create/edit/delete, blocked-date add/remove and collector create/deactivate were **not** repeated (they write to the live database). They were executed and documented on this same build in `QA_REPORT.md` (25 Dec 2026) and `HERO_SECTION_QA_REPORT.md`.
