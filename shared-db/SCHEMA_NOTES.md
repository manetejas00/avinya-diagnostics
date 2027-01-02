# Shared Database — Schema & Migration Notes

One shared MySQL 8.x database **per environment** (local and production are separate databases). Two domains remain separate; only storage is consolidated.

| Prefix | Scope | Tables |
|---|---|---:|
| `adm_` | Centralized admin / RBAC / sessions / audit | 6 |
| `acf_` | Avinya Care Foundation (NGO) | 18 |
| `avd_` | Avinya Diagnostics | 36 |
| **Total** | | **60** |

Files:

- `schema/00_central_admin.sql` — `adm_roles`, `adm_permissions`, `adm_role_permissions`, `adm_users`, `adm_sessions`, `adm_audit_logs`; idempotent seed for 6 roles and 49 namespaced permissions (`ngo.*`, `diag.*`, `admin.*`).
- `schema/01_ngo_tables.sql` — all 18 NGO tables prefixed `acf_`.
- `schema/02_diag_tables.sql` — all 36 Diagnostics tables prefixed `avd_`, including prefix-renamed foreign key targets.
- `migrations/migrate-shared-db.php` — standalone PDO CLI migration/verification tool.
- `config/shared-db.env.example` — local + production environment template.

## Schema derivation and additive columns

**NGO (`acf_`)**: derived from `api/db.php` `autoMigrateDatabaseTables()` + `ensureStaffSessionSchema()` and its additive `ALTER TABLE` checks, plus `api/camp-store.php` (`camp_registrations`), `api/camp-admin.php` (`camp_mail_attempts`), `api/google-volunteer-sync.php` (`google_form_sync_receipts`), and `api/admin-data.php` (`google_form_config`). All additive runtime columns are folded into the base `CREATE TABLE IF NOT EXISTS` definitions: `form_submissions.category/payment_status/is_anonymous`, `diagnostic_tests.provider_id/b2b_price/sample_type/icon`, `diagnostic_bookings.provider_id`, `users.session_token/session_expires/doctor_id/provider_id/must_change_password/password_changed_at/phone/avatar`, `galleries.video/media_type/created_by/updated_by/image_only`. Column names, types, defaults and indexes are preserved from source; `ENGINE=InnoDB` was made explicit on the four runtime-created tables that omitted it.

**Diagnostics (`avd_`)**: derived from `database/schema.sql`, which is the final consolidated post-migration state. Additive columns from migrations 001–017 are therefore already incorporated: 004 pricing fields + `appointment_tests.standard_amount/discount_percent`, 005 home-collection address/contact fields + `collection_fee` + `sample_collections.handover_notes/handed_over_at/handed_over_by_user_id`, 008 `tests.sample_requirements` + `test_imports`, 009 `tests.what_it_does/why_it_is_done/how_it_is_done`, 012 soft-delete `deleted_at` columns, 014 `payment_method`/`method` enum values and `uq_payments_appointment`, 017 nullable `test_packages.price` and `status` draft enum. **No additive schema columns from 001–017 were omitted.** Non-schema items intentionally excluded: 015 `contact_phone` DML update (data, not DDL), 016 (no such file in the source migrations directory), 002/007/010/011/013 (data/seeder migrations), and the retired multi-centre layer from 003 removed by 006 (`test_centers` table and `test_center_id` columns). `test_centers` appears only in source `DROP` lines and is absent from the shared schema.

**Central admin (`adm_`)**: `adm_users` has both `UNIQUE (site_key)` (values `ngo:<id>`, `diag:<id>`) and `UNIQUE (site_scope, email)` so the two user bases cannot collide. `password_hash` is copied verbatim; opaque session tokens are stored only as SHA-256 hashes (`session_token_hash`). Legacy roles map as follows:

| Source | Legacy role | `adm_roles.name` |
|---|---|---|
| NGO | `superadmin`, `super_admin`, `root` | `super_admin` |
| NGO | `admin` | `ngo_admin` |
| NGO | `manager` | `ngo_manager` |
| NGO | anything else | `viewer` |
| Diagnostics | `super_admin` | `super_admin` |
| Diagnostics | `lab_admin`, `admin` | `diag_admin` |
| Diagnostics | `crm`, `receptionist`, `test_center`, `patient`, `staff` | `diag_staff` |
| Diagnostics | `disabled`, anything else | `viewer` |

## Migration procedure (safe, no data duplication or loss)

1. **Back up first**: `mysqldump --single-transaction --routines --triggers` both source databases and any existing target shared database. Verify backups are restorable before proceeding.
2. **Local vs production**: use distinct `SHARED_DB_NAME` values (e.g. `avinya_shared_local` and `avinya_shared_prod`) and distinct credentials. Never test against the production shared database; `SHARED_DB_ENABLED=false` until cutover is verified.
3. **Preview** (read-only; no schema or data writes):
   ```powershell
   php shared-db/migrations/migrate-shared-db.php --source-site=ngo --dry-run
   php shared-db/migrations/migrate-shared-db.php --source-site=diag --dry-run
   ```
4. **Preferred zero-contact migration** (source DBs stay completely untouched; both source DBs and target shared DB live on the same MySQL server, with `SHARED_DB_SOURCE_NAME` set per pass):
   ```powershell
   # NGO pass
   $env:SHARED_DB_SOURCE_NAME = "avinya_care_foundation"
   php shared-db/migrations/migrate-shared-db.php --source-site=ngo
   # Diagnostics pass
   $env:SHARED_DB_SOURCE_NAME = "avinya_diagnostics"
   php shared-db/migrations/migrate-shared-db.php --source-site=diag
   php shared-db/migrations/migrate-shared-db.php --verify-only
   ```
   Each pass applies the three idempotent schema files, copies only its own site's unprefixed tables into `acf_*`/`avd_*`, and consolidates its `users` into `adm_users` with site-scoped keys.
5. **Same-database staging variant**: if both legacy databases were restored into the shared DB, note that both sites had a table named `users`, which cannot coexist unprefixed in one schema. Rename one (e.g. `ngo_users_staging`, `diag_users_staging`) and run with `--ngo-users-source=ngo_users_staging --diag-users-source=diag_users_staging`, or run two passes with `--source-site=ngo` and `--source-site=diag`. When only one unprefixed `users` table is present, the script identifies its site from its columns (`user_id`+`role` = NGO; `role_id`+`is_demo` = Diagnostics) and copies it only to the matching prefix and `adm_users` scope; if the schema is ambiguous it skips `users` with a warning rather than mixing user bases.
6. **Repeatability**: re-running any pass is safe. Copies use explicit `SHOW COLUMNS` intersection (mismatched schemas never break the insert) and `ON DUPLICATE KEY UPDATE col = col` no-op updates, so duplicate keys are skipped and existing target rows are never overwritten. The script prints a JSON summary with `rows_copied`, `duplicates_skipped`, `warnings`, `errors`, and verification results.
7. **Cutover**: point each site's DB configuration at the shared DB with its prefix (`acf_` for NGO, `avd_` for Diagnostics), enable `SHARED_DB_ENABLED=true` per environment, and provision a unique `SHARED_ADMIN_API_SECRET` outside the repository in production. Domains remain separate.

## Rollback safety

- The migration script contains **no** `DROP TABLE`, `TRUNCATE`, `DELETE`, `UPDATE` on source tables, or `ALTER TABLE`. Source schemas and rows are read-only throughout; `--dry-run` and `--verify-only` perform zero writes.
- Rollback is a configuration change: point each site back to its original database. The original databases are unchanged.
- Prefixed tables are isolated from each other; removing a site's shared prefix connection never affects the other site's data. Any manual cleanup of prefixed tables is an explicit operator action and must be preceded by a fresh dump.
- `adm_*` can be rebuilt by re-running the schema files and the two user-base passes; user password hashes are preserved verbatim.

## Verification queries

```sql
-- 1. Expected table counts (6 adm_, 18 acf_, 36 avd_)
SELECT 'adm_' AS prefix, COUNT(*) AS tables FROM information_schema.tables
 WHERE table_schema = DATABASE() AND table_name LIKE 'adm\_%'
UNION ALL SELECT 'acf_', COUNT(*) FROM information_schema.tables
 WHERE table_schema = DATABASE() AND table_name LIKE 'acf\_%'
UNION ALL SELECT 'avd_', COUNT(*) FROM information_schema.tables
 WHERE table_schema = DATABASE() AND table_name LIKE 'avd\_%';

-- 2. Site-scoped central users and password-hash preservation
SELECT site_scope, COUNT(*) AS users, SUM(password_hash IS NOT NULL AND password_hash <> '') AS with_hash
  FROM adm_users GROUP BY site_scope;
SELECT site_key, email, role_id, status FROM adm_users ORDER BY site_key LIMIT 20;

-- 3. Role / permission seed counts
SELECT (SELECT COUNT(*) FROM adm_roles) AS roles,
       (SELECT COUNT(*) FROM adm_permissions) AS permissions,
       (SELECT COUNT(*) FROM adm_role_permissions) AS grants;

-- 4. Source vs prefixed target row counts (run in the source DB or with qualified names)
SELECT (SELECT COUNT(*) FROM <source_db>.users) AS ngo_users_src,
       (SELECT COUNT(*) FROM acf_users) AS ngo_users_acf,
       (SELECT COUNT(*) FROM adm_users WHERE site_scope = 'ngo') AS ngo_users_adm,
       (SELECT COUNT(*) FROM <diag_source_db>.users) AS diag_users_src,
       (SELECT COUNT(*) FROM avd_users) AS diag_users_avd,
       (SELECT COUNT(*) FROM adm_users WHERE site_scope = 'diag') AS diag_users_adm;

-- 5. Foreign-key integrity in Diagnostics tables (must return 0 rows)
SELECT table_name, constraint_name FROM information_schema.key_column_usage k
 JOIN information_schema.referential_constraints rc
   ON rc.constraint_schema = k.constraint_schema AND rc.constraint_name = k.constraint_name
 WHERE k.table_schema = DATABASE() AND k.table_name LIKE 'avd\_%'
   AND k.referenced_table_name IS NULL;
```

## Verification status

Structural validation of all SQL files was performed with Node 26 (balanced parentheses/quotes, no `DROP TABLE`, expected prefixed table names, `CREATE TABLE IF NOT EXISTS`, statement counts). No PHP binary is available in this environment, so `migrate-shared-db.php` was **not** PHP-runtime-tested or executed against MySQL; run `--dry-run`, `--verify-only`, and `php -l` on the target host before production use.
