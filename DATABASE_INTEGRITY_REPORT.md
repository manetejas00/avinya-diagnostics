# DATABASE INTEGRITY REPORT — Avinya Diagnostics

**Date:** 25 December 2026
**Database:** MySQL 8.0.46 · schema `avinya_diagnostics` · host `127.0.0.1:3306` (`DB_HOST`/`DB_NAME` in `.env`; `APP_ENV=development`, `APP_DEBUG=true`)
**Environments:** this is the **only** database connected to the app and to the staging tunnel (`trycloudflare` → local dev servers). **No Hostinger/production database exists or was touched** (Hostinger deploy has not been executed). No DROP/TRUNCATE/ALTER/INSERT/UPDATE/DELETE was run during this audit (read-only verification).

## 1. Backup & verification (taken first)

| Item | Value |
|---|---|
| Command | `mysqldump -u root --single-transaction --routines --triggers --events avinya_diagnostics \| gzip > backups/avinya_diagnostics_20261225-234721.sql.gz` |
| Location | `backups/avinya_diagnostics_20261225-234721.sql.gz` (project root, **outside** `public_html`/`public`; `backups/` added to `.gitignore`, not committed) |
| Size | 34 KB |
| SHA-256 | `1865dae72353710c68619e7fff9c6942097140cfe7632b250bb97708d84a5215` |
| gzip integrity | `gzip -t` OK |
| Restore-read proof | Restored into scratch DB `avinya_restore_check`: 35 tables vs live 35; row counts equal for `tests` 70, `appointments` 41, `users` 38, `notifications` 59, `reports` 26, `payments` 41 → scratch DB dropped |
| Audit-time mutation check | Before/after snapshots of `tests, appointments, patients, payments, invoices, sample_collections, reports, collection_staff, users, test_packages, laboratory_settings` were identical except `users.last_login_at` + 3 `auth_tokens` rows from audit logins (operational, not business data) |

## 2. Schema state

- **Migrations on disk:** 7 (`database/migrations/2026_12_25_001…007`).
- **Applied (`schema_migrations`):** all 7 — 001 CRM schema, 002 CRM demo data, 003 roles/test_centers (historical), 004 pricing fields, 005 home collection, 006 single-lab removal, 007 price-list import (applied 22:59:18).
- **Pending migrations:** none.
- **Tables:** 35; **Foreign keys:** 48; InnoDB, utf8mb4/utf8mb4_unicode_ci.
- Note: migration 001–003 are historical; `schema.sql` already contains their final effect, and the deploy runner bootstraps `schema_migrations` for legacy databases (it never re-applies 003 after single-lab removal).

## 3. Table inventory & row counts (read-only, exact)

| Group | Table | Rows | Notes |
|---|---|---|---|
| Access | roles | 7 | super_admin, lab_admin, crm, lab_technician, collection_staff, patient, disabled (4 former test-center users are disabled + soft-deleted) |
| | permissions | 31 | includes `pricing.view`, `pricing.manage`; `centers.*` removed |
| | role_permissions | 92 | |
| | users | 38 | 38 rows; 33 non-deleted; patients are users too |
| | auth_tokens | 62 | SHA-256 hashes; audit logins added 3 |
| Patients | patients | 23 | 20 seeded + 3 from QA/CRM tests |
| | patient_family_members | 4 | |
| Staff | collection_staff | 6 | 5 active, 1 soft-deleted QA collector |
| Catalogue | test_categories | 8 | all active |
| | tests | 70 | **60 supplied/valid + 10 legacy demo/incomplete** (see LIVE_DATA_AUDIT) |
| | test_packages | 5 | all built from legacy demo tests 1–10 ⚠️ |
| | test_package_items | 19 | |
| | time_slots | 6 | global, active |
| | laboratory_settings | 14 | `lab_address`, `lab_email`, `lab_operating_hours`, `report_contact_info` blank; `report_note` demo wording |
| | collection_blocked_dates | 0 | |
| Bookings | appointments | 41 | ids 1–42 with id 31 missing (historical gap, no FK impact); latest id 42 `TPL-2026-000041` created 23:43 outside this audit — preserved |
| | appointment_tests | 50 | price + standard + discount snapshots |
| | appointment_status_history | 205 | actor + timestamp per change |
| | appointment_sequences | 1 | |
| Samples | sample_collections | 35 | |
| | sample_tracking | 57 | |
| | laboratory_samples | 19 | |
| Reports | reports | 26 | |
| | report_files | 13 | private storage |
| Billing | invoices | 41 | |
| | payments | 41 | simulated online payments only |
| CRM | crm_leads | 15 | |
| | crm_activities | 37 | |
| | crm_lead_sequences | 1 | |
| Platform | notifications | 59 | in-app only |
| | contact_messages | 3 | |
| | faqs | 10 | |
| | audit_logs | 134 | |
| | rate_limits | 7 | |
| Meta | schema_migrations | 7 | |

## 4. Relationship & consistency checks

| Check | Result |
|---|---|
| Appointments without invoice | 0 ✅ |
| Payments without invoice | 0 ✅ |
| Appointments without report | 15 — expected: report rows are created lazily when the appointment reaches the testing stage (early-stage bookings/report not yet due) |
| Appointments without sample_collection | 6 total: 2 cancelled (id 7, 14) + **4 active early-stage seeded appointments** (id 8, 9, 21, 22 at Booking Confirmed / Appointment Scheduled). `AppointmentService::ensureSampleCollection()` creates the row lazily on first assignment/status update — by design, flagged for awareness |
| Duplicate test codes | 0 ✅ |
| Duplicate test names | 3 pairs (legacy demo ↔ imported: Lipid Profile, LFT, KFT) ⚠️ |
| Pricing arithmetic mismatches (70 rows) | 0 ✅ |
| Negative discounts / selling above standard / selling below net | 0 / 0 / 0 ✅ |
| Tests missing Net or Standard | 10 (the legacy seed tests) ⚠️ |
| Tests with empty description / preparation_instructions | 60 (imported) — not on the supplied sheet |
| Single-lab check | `test_centers` table 0, `%center%` columns 0, `test_center` role 0, `centers.*` permissions 0 ✅ |
| Soft-deleted rows | tests 0, users/patients/collection_staff counted above; no orphan FKs observed |

## 5. Risks & observations

1. **Legacy demo catalogue mixed with live catalogue** — 10 demo tests (active, ₹7,350 combined, no cost) + 5 demo packages built on them. Needs a business decision (deactivate/remove/keep) before launch.
2. **Lazy sample-collection rows** for 4 early-stage seeded appointments — harmless (created on first workflow action), but any report assuming 1:1 for non-cancelled early-stage appointments should account for it.
3. **Historical appointment id gap (31)** and a booking created outside this audit (id 42, `TPL-2026-000041`, 23:43) — data preserved; no action.
4. **Demo/seed data still in other tables** (20 demo patients, demo users with known `Demo@1234` password, CRM demo leads, demo report PDFs, `report_note` demo wording) — must be reviewed before going live on Hostinger (`IMPLEMENTATION_PLAN.md` §4).
5. **No production backup policy yet** — the Hostinger deployment must set up scheduled `mysqldump` backups before accepting real bookings; backups must stay outside `public_html`.
6. Backup created during this audit lives only on the local machine; copy it to a safe off-machine location if this data is already considered live.
7. `schema.sql` + `seeders.sql` for fresh installs were verified in a scratch DB in the previous turn (35 tables, 70 tests after migration 007); no fresh install was re-executed in this audit (would not touch `avinya_diagnostics`).
