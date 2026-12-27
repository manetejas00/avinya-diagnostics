# IMPLEMENTATION PLAN — Recommended Changes, Migration Plan & Approval Gates

> **Current plan update — 27 December 2026:** The 25 December planning snapshot below is historical and is not the current execution status. The implementation must keep the existing React + Core PHP + MySQL app; do not replay the demo seeder, rewrite to Laravel, overwrite live data, or deploy without explicit authorization. See `PROJECT_AUDIT_REPORT.md`, `DATABASE_AUDIT_REPORT.md`, and `PARTNER_INTEGRATION_AUDIT.md` for evidence and blockers.

## Current scope status (27 December 2026)

| Workstream | Current status | Gate / evidence |
|---|---|---|
| Repository architecture audit | Completed from checked-in files | `PROJECT_AUDIT_REPORT.md`; implementation is Core PHP, not Laravel. |
| Database schema audit | Repository schema reviewed; production DB inventory not available | `DATABASE_AUDIT_REPORT.md`; no production write/read was performed. |
| Partner fact review | Owner authorized public partner identification on 27 December 2026; operational availability and service scope remain unverified | `PARTNER_INTEGRATION_AUDIT.md`; do not imply particular services or booking arrangements. |
| Existing diagnostic platform | Preserved; earlier local QA evidence still applies only to existing journeys | `QA_EXECUTION_REPORT.md`; API 134/135 pass, browser 26/26 pass before this new scope. |
| Homepage partner carousel | Implemented in source; not deployed | Official-site logo assets; section labelled “Our partners”; no pause control. |
| Eye-procedure workflow | Removed from source/routes/schema/seed files and its planned migration deleted on owner request | No live DB changes performed; actual database migration/table state was not checked and remains unknown. |
| Cancer/insurance workflows | Not implemented | Clinical, provider, legal, routing and product details remain unverified. |
| New phone `7447441116` | Owner-approved 2026-12-27; source/docs synchronized | Existing production database setting/FAQ needs migration `2026_12_27_015_contact_phone.sql`; not executed, and no live migration/deployment is authorized by this prompt. |
| Production seed/migration/deployment | Not performed | Seeder is demo data with fixed IDs; new master prompt forbids automatic production deployment. |

## Safe implementation order for the current master scope

1. Complete audits and source review. (Current audit documents above.)
2. Establish an explicit partner/service data contract; keep unknown historical provider attribution null.
3. Maintain the homepage partner carousel using the owner-authorized logos and official links; do not infer service availability or booking arrangements.
4. Add clinician/provider-reviewed cancer-screening education and database-backed catalog references; do not create products/prices from proposed templates.
5. Add insurance enquiry models/endpoints only after user approval and data-model review.
6. Add approved service/package management to admin only after data model and permissions are reviewed.
7. Update contact details only after explicit business confirmation, then synchronize visible UI, email/notification templates, SEO and documentation from a single config source.
8. Run additive migrations locally against a disposable copy; run existing and new API/browser tests; preserve current booking/payment records.
9. Complete asset rights review and image QA. Use official partner logos only as provided/authorized; never recreate logos.
10. Update all Markdown/docs; review diff and prepare deployment checklist. Wait for a separate explicit production deployment authorization.

**Date:** 25 December 2026
**Status:** Planning only. **Nothing below has been executed.** No business data, prices or settings were changed during the audit.
**Inputs:** `PROJECT_AUDIT.md`, `LIVE_DATA_AUDIT.md`, `DATABASE_INTEGRITY_REPORT.md`, `PRICING_AUDIT.md`, `FUNCTIONALITY_AUDIT.md`, `SECURITY_AUDIT.md`, `SKILLS_AUDIT.md`.
**Previous plan archived:** `docs/archive/IMPLEMENTATION_PLAN-2026-12-25-pre-live-data-audit.md`

---

## 1. Audit verdict in one screen

| Question | Answer |
|---|---|
| What exists | Core PHP 8 API (13 controllers, 12 services, 120 routes) + React/Vite frontend (public 16 / patient 8 / admin 23 pages) + MySQL `avinya_diagnostics` (35 tables); pricing engine, cart, home collection, collectors, reports, CRM, dashboard. |
| What is working | Everything exercised in the read-only audit: 40+ routes render with 0 console errors; live pricing display; cart; checkout step 2; patient & admin areas; 70 tests listed; 60 real tests price-verified; permissions/pricing gating verified; PHP lint clean; 27/27 pricing formula checks pass; mobile 390 has no overflow. |
| What is broken | **Nothing observed.** |
| What is missing | Real payment gateway (simulated online payment only); email/SMS/WhatsApp notifications (in-app only); automated test framework; Hostinger production deploy & backup schedule; CB234 Vitamin B12 (blank price on sheet). |
| What data is present | 70 tests (60 supplied + 10 legacy), 8 categories, 5 packages, 41 appointments, 23 patients, 35 sample collections, 26 reports, 41 invoices/payments, 15 CRM leads, 14 lab settings, 134 audit log rows. |
| What is inconsistent | 10 active **legacy demo tests** not in the supplied list (no cost, ₹7,350 combined, 3 duplicate names with real tests) and 5 demo packages built on them; 60 imported tests lack descriptions/preparation instructions; several fields were derived at import (category, sample type, TAT, home-collection flag, 4 name clean-ups). **Zero pricing/value mismatches, zero duplicate codes, zero margin violations.** |
| What needs to change | Business decisions on the legacy demo data, CB234, derived fields, pre-launch settings/demo cleanup, payments & notifications, and deployment hardening. |
| Migrations required now | **None** for audit findings. Optional approval-gated migrations listed in §5. |
| Operations needing approval | §3 (A1–A7). |
| Safe execution order | §6. |

---

## 2. Stack note (no change recommended now)

The brief says "Laravel + React + MySQL"; the repo is **Core PHP 8 + PDO + React + MySQL**. Rewriting to Laravel would touch every route/service, require Composer on Hostinger and risk the working catalogue/booking data. **Recommendation:** keep Core PHP (already requested in the previous turn), and treat the brief's "Laravel" wording as a mismatch to note rather than an action. If Laravel is truly required, that is a separate, large migration project to plan on its own.

---

## 3. Approval-required business actions (do NOT execute until approved)

| ID | Decision needed | Options | Recommended | Data impact if approved |
|---|---|---|---|---|
| **A1** | **Legacy seed/demo tests** (10 rows, ids 1–10: HEM-001, BIO-001, BIO-002, END-001, BIO-003, BIO-004, END-002, END-003, URN-001, SER-001) — active in live catalogue, not part of supplied list, no cost data | (a) Deactivate (`status='inactive'`, hidden from customers but kept for historical appointment snapshots) · (b) keep as-is · (c) supply real Net/Standard and keep · (d) remove from catalogue | **(a) deactivate** — reversible, preserves 30 seeded appointments' snapshots and IDs | Only `tests.status` → `inactive` (10 rows). No delete. |
| **A2** | **Demo packages** (5 packages built only from tests 1–10) | (a) deactivate packages alongside A1 · (b) rebuild packages from real tests (needs real package compositions & prices) · (c) keep | **(a) deactivate** with A1, or **(b)** once real package data is supplied | `test_packages.status` → `inactive` (5 rows) or new real package data |
| **A3** | **CB234 Vitamin B12** — printed row 56 has blank price cells | Provide real Net Amount & Standard Price → add test (50% markup → Selling) | **Add only with real values** (no invented price) | 1 new test row once values are provided |
| **A4** | **Derived fields for the 60 imported tests** — category, sample type, TAT, `home_collection_available=0` on PR161/CY005/VDC1658/VDC1544/VDC1659/VDC1660, and 4 cleaned names (CB076, MB009, CB106, VDC1660) | Confirm as-is or supply corrections | Confirm; correct via admin UI or one-off data migration with a mapping file | Only corrected fields change |
| **A5** | **Descriptions & preparation instructions** for the 60 real tests | Supply approved content | Leave empty until supplied (no invented medical advice) | Text fields only |
| **A6** | **Pre-launch demo cleanup** — demo accounts `Demo@1234`, 20 demo patients, demo CRM leads, demo report PDFs, `report_note` demo wording | Remove/rotate/keep in dev | Rotate/disable demo logins + clean demo records before live Hostinger launch (keeping the real test catalogue) | Deactivation/soft-delete of demo records; report_note text update |
| **A7** | **Payments & notifications** — real gateway (Razorpay?) and email/SMS/WhatsApp provider | Configure a provider and credentials | Decide gateway/provider; until then keep simulated payment + in-app notifications clearly labelled | Code integration + credentials (secrets in Hostinger `.env`, not git) |

---

## 4. Recommended safe implementation order (after approvals)

### Phase 0 — Safety (every time before a data change)
1. Fresh `mysqldump --single-transaction --routines --triggers --events` to `backups/` + `gzip -t` + checksum.
2. Restore-read check into a scratch DB; drop the scratch DB.
3. Record before-snapshot row counts of affected tables.

### Phase 1 — Catalogue cleanup (requires A1/A2 decision)
- Preferred: **incremental data migration** `database/migrations/2026_12_25_008_legacy_catalogue_cleanup.sql`:
  - `UPDATE tests SET status='inactive', updated_at=NOW() WHERE code IN ('HEM-001','BIO-001','BIO-002','END-001','BIO-003','BIO-004','END-002','END-003','URN-001','SER-001') AND status='active';` (guarded by code list; no delete, no price change — prices remain untouched for historical snapshots).
  - Optionally `UPDATE test_packages SET status='inactive' …` for the 5 demo packages.
  - Record in `schema_migrations`; add audit-log entry via the normal admin path if done through the UI instead.
- Alternative safer UX: edit those 10 tests one-by-one in `/admin/tests` (Status → Inactive) — no SQL needed, respects pricing save rules (legacy incomplete tests can be saved unchanged).
- **Never** `DELETE` or `TRUNCATE` tests — historical `appointment_tests` rows keep snapshots, but keeping rows is cleaner.

### Phase 2 — CB234 & derived-field corrections (requires A3/A4/A5)
- CB234: add through `/admin/tests` (admin UI calculator) once Net/Standard are provided; category/sample type/TAT supplied by business.
- Derived-field corrections: via `/admin/tests` edit (with the pricing calculator showing valid 33.33% margin, so saves pass) or a mapping-driven migration file committed for review. Keep 50% markup → selling stays consistent unless business changes it.
- Descriptions/preparation instructions: via admin UI; no fabricated medical advice.

### Phase 3 — Pre-launch hardening (requires A6/A7)
- Rotate/disable `@demo.avinya.test` accounts; clean demo patients/leads/reports; set `report_note` to real wording.
- Fill `lab_operating_hours`, `report_contact_info`, `lab_address` only when officially confirmed (brand governance: do not invent).
- Decide payment gateway + notifications provider; implement integration with webhooks, idempotency, and `.env` secrets on Hostinger (outside `public_html`).
- Add a scheduled Hostinger database backup (cron/mysqldump to a private directory outside `public_html`).
- Deployment checklist: `APP_ENV=production`, `APP_DEBUG=false`, HTTPS, `public_html` permissions, `storage/` outside web root.

### Phase 4 — QA after any approved change
- Re-run `php backend/scripts/qa_pricing_test.php`; re-run read-only reconciliation CSV; browser smoke of `/tests` (60 real tests visible, 10 legacy hidden if A1 approved), `/admin/pricing` (Pricing Issues count), `/admin/home-collections`.
- Verify with before/after snapshots; keep the pre-change backup paths in the QA report.

---

## 5. Migration plan (only if approvals granted)

| File | Type | Contents | Destructive? |
|---|---|---|---|
| `2026_12_25_008_legacy_catalogue_cleanup.sql` | data migration | Deactivate the 10 legacy seed tests (explicit code list) and optionally the 5 demo packages; records in `schema_migrations`; idempotent (`WHERE status='active'`) | No deletes/drops; only `status` set to `inactive` |
| `2026_12_25_009_add_cb234_vitamin_b12.sql` | data migration (only with real values) | Insert `CB234` with supplied Net/Standard, 50% markup derived Selling, category/sample type/TAT supplied | Insert-only, unique code guarded |
| `2026_12_25_010_derived_field_corrections.sql` | data migration (only if corrections supplied) | Mapping-driven updates of category/sample_type/TAT/name/home_collection_available for specific codes | Update only specified columns |
| — | none | No schema change is required for any audit finding | — |

All migrations would follow the existing runner (`schema_migrations`), be tested on a scratch DB first (`schema.sql`+`seeders.sql`+007+new), then applied to `avinya_diagnostics` after a fresh backup. Deploy script already applies pending migrations safely.

---

## 6. Risks

| Risk | Mitigation |
|---|---|
| Changing the wrong catalogue rows | Explicit `code` lists in migrations; admin-UI alternative; before/after reconciliation; backups |
| Legacy tests referenced by historical appointments/packages | Deactivate (`status='inactive'`) instead of delete; snapshots in `appointment_tests` unaffected |
| Inventing prices or medical content | CB234/derived fields/descriptions wait for business input; NULL/incomplete status used until verified |
| Staging tunnel points at the same live database | Any browser action that writes hits the real DB — keep browser QA read-only until launch separation exists |
| Hostinger deploy without DB backup | Mandatory fresh dump + restore-read check before first deploy; schedule backups |
| Demo credentials live during real use | Approval item A6 before launch; rotate secrets |

---

## 7. Status

- **This turn = audit only.** Deliverables written: `PROJECT_AUDIT.md`, `LIVE_DATA_AUDIT.md`, `DATABASE_INTEGRITY_REPORT.md`, `PRICING_AUDIT.md`, `FUNCTIONALITY_AUDIT.md`, `SECURITY_AUDIT.md`, `SKILLS_AUDIT.md`, `IMPLEMENTATION_PLAN.md`; evidence in `docs/qa/audit-2026-12-25/`.
- **Waiting for approval** on A1–A7 before any change to live business data. No migration, price edit, delete or catalogue change has been executed.
