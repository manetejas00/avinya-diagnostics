# DEMO DATA CLEANUP — remove demo records, keep all login information

**Date:** 26 December 2026
**Database:** `avinya_diagnostics` (local live DB)
**Goal:** Remove all demo / seeded business records from the database while **keeping every login account and credential** for now.

**Backup before changes:** `backups/avinya_diagnostics_20261226-010035_pre_demo_cleanup.sql.gz` (36 KB, gzip-tested, sha256 `d3e14ec565d3e4d3d281c3917c64a02b869fed8bf890b77f6f3c862c5429a907`).
**Tool:** `backend/scripts/purge_demo_records.php` (dry-run by default; `--apply` runs everything in one transaction with safety checks that roll back if any preserved record count changes).

---

## 1. What was removed (demo / seeded business records)

| Table / item | Rows removed |
|---|---:|
| `appointments` | 42 |
| `appointment_status_history` | 213 |
| `appointment_tests` | 51 |
| `sample_collections` | 36 |
| `sample_tracking` | 58 |
| `laboratory_samples` | 19 |
| `reports` | 27 |
| `report_files` | 13 |
| `invoices` | 42 |
| `payments` | 42 |
| `notifications` | 68 |
| `crm_leads` | 15 |
| `crm_activities` | 37 |
| `contact_messages` | 3 |
| `patient_family_members` | 4 |
| `patients` (demo / QA patient profiles — all except the real account's profile) | 22 |
| `faqs` (seeded demo FAQs, incl. demo wording) | 10 |
| `test_packages` + `test_package_items` (demo packages built on demo tests) | 5 + 19 |
| `tests` (soft-deleted legacy demo tests: HEM-001, BIO-001…004, END-001…003, URN-001, SER-001) | 10 |
| `test_categories` (empty demo-only category "Urine Analysis") | 1 |
| `collection_staff` (soft-deleted QA Collector row) | 1 |
| `audit_logs` (demo/test activity log) | 161 |
| `rate_limits` (transient throttle rows) | 7 |
| `laboratory_settings.report_note` — demo text ("Demo report generated for development and QA…") cleared | 1 setting |
| Demo report PDF files removed from `backend/storage/reports/` | 13 files |

All deletes ran in one transaction in child→parent FK order. `tests` (real catalogue) and every login table were protected by in-transaction safety assertions.

## 2. What was kept

| Kept | Count / detail |
|---|---|
| **All login accounts & credentials** | `users` = 38 (super admin, lab admin, CRM, technicians, collectors, demo patient logins, the real account **Tejas Mane** `manetejas00@gmail.com`, QA/disabled accounts) — untouched |
| **Auth / RBAC / sessions** | `roles` 7, `permissions` 31, `role_permissions` 92, `auth_tokens` (unchanged by the cleanup) |
| **Real account's patient profile** | `patients` id 21 — Tejas Mane (linked to user 33, `is_demo = 0`) — untouched |
| **Collector staff profiles for active collector logins** | `collection_staff` ids 1–5 (users 8–12) so collector logins keep working |
| **Real test catalogue** | 61 supplied tests (60 active + `CB234` Vitamin B12 incomplete draft), all home-collection enabled; 7 categories |
| **Operational settings** | `laboratory_settings` 14 keys (lab name, contact, socials, capacity, home-collection config, cancellation policy); only the demo `report_note` text was cleared |
| **Booking configuration** | `time_slots` 6; `appointment_sequences` and `crm_lead_sequences` counters (next references continue without reuse); `collection_blocked_dates` 0 |
| **Schema/migrations** | `schema_migrations` 12 |

**Final DB state:** appointments 0 · reports 0 · invoices 0 · payments 0 · sample_collections 0 · notifications 0 · crm_leads 0 · crm_activities 0 · contact_messages 0 · faqs 0 · test_packages 0 · patients 1 · users 38 · tests 61 (visible) · categories 7 · time_slots 6.

## 3. Notes

- **Demo patient logins:** the accounts (`patient1@demo.avinya.test` …) were kept per the “keep all login information” instruction, but their demo patient profiles/bookings were removed. Logging in still works; the patient portal shows a clear “Patient profile not found for this account.” error state (verified — screenshot `docs/qa/demo-cleanup/01-demo-patient-login-after-cleanup.png`). The real account (Tejas Mane) keeps its patient profile and a working portal.
- **Demo staff logins** (super admin, lab admin, CRM, technicians, collectors — password `Demo@1234`) continue to log in and use every admin module; lists show clean empty states.
- **FAQs:** the seeded demo FAQs (two of which contained demo-specific wording) were removed; the FAQ page and home FAQ section show their empty states until real FAQs are added in Admin → FAQs.
- **Report note setting:** cleared (was “Demo report generated for development and QA…”); set the real report note in Admin → Settings when ready.
- **Audit logs:** cleared with the demo data; the 7 rows now present are only from the post-cleanup verification logins.
- **What is not cleaned:** `seeders.sql` still contains demo seed data for fresh development installs. For a fresh production install, do not run `seeders.sql`, or run the purge script afterwards.

## 4. Re-using the cleanup (e.g. Hostinger / staging)

```bash
# 1) Backup first (verified)
mysqldump -u <user> -p <db> | gzip > backup_before_cleanup.sql.gz && gzip -t backup_before_cleanup.sql.gz

# 2) Preview (no changes)
php backend/scripts/purge_demo_records.php

# 3) Apply (single transaction + safety checks)
php backend/scripts/purge_demo_records.php --apply
```

The script keeps users/roles/permissions/auth tokens, collector staff profiles (non-deleted), patient profiles linked to active non-demo users (`users.is_demo = 0`), non-deleted tests, non-empty categories, settings, time slots and sequences. It aborts and rolls back if any preserved count would change.

## 5. Verification performed

- **DB:** counts before/after match the tables above; `users` 38, `roles` 7, `permissions` 31, `role_permissions` 92 unchanged; 61 real tests (all home collection) and 7 categories remain; Tejas Mane patient profile remains; `laboratory_settings.report_note` now empty; storage contains only `.gitkeep`.
- **API:** `/public/tests` 60 active, `/public/categories` 7, `/public/packages` 0, `/public/faqs` 0, `/public/home` returns 6 popular tests + empty packages/FAQs, `/public/time-slots` returns 6 slots; admin login works with 31 permissions; `/admin/dashboard`, appointments, patients (1), tests (61), packages/faqs/reports/payments/CRM/samples (all empty), settings, time-slots, audit-logs all return HTTP 200; collector login works (0 assigned appointments); demo patient login authenticates and `/patient/profile` returns 404 “Patient profile not found for this account.”
- **Browser:** public pages (Home — 6 tests, no FAQ section, packages empty note; Tests 60; Packages/FAQs empty states; Track Coming Soon) and admin pages (`/admin`, appointments, patients 1 row, tests 15/page, packages, FAQs, reports, payments, CRM leads, settings, audit logs) load cleanly with 0 console errors; demo patient login shows graceful error state with no crash.
