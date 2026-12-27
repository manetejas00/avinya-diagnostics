# Hostinger Database Connection Reference

**Sensitivity:** Internal operational reference. Do not add passwords, access tokens, private keys, or database dumps to this file or to Git.

**Panel reviewed:** Hostinger hPanel → Websites → `diagnostics.avinyacarefoundation.org` → Databases  
**Review dates:** 2026-12-27 and 2026-12-28  
**Scope:** Hostinger hPanel/phpMyAdmin connection verified. On 2026-12-28, the owner-approved contact migration was applied to this Diagnostics database; no user rows were changed.

## Diagnostics database shown in Hostinger

| Setting | Value | Evidence / status |
|---|---|---|
| Database name | `u382139760_avinya_diag` | Displayed for the Diagnostics website in hPanel |
| Database user | `u382139760_diag_app` | Displayed beside the Diagnostics database |
| State | Assigned | Displayed in hPanel |
| Approximate size | 5 MB | Displayed in hPanel at review time |
| External connections | Off | Displayed in hPanel; remote clients cannot connect directly |
| Host and port | Hostinger phpMyAdmin session showed `127.0.0.1:3306` | This is the Hostinger phpMyAdmin server display, not a verified external-connection endpoint |
| Password | Not recorded here | Retrieve/manage it only through authorized Hostinger controls or the approved secret store |

The panel also showed a separate database, `u382139760_ngo_staging`, with user `u382139760_ngo_staging`. **Do not use that database for Avinya Diagnostics.** Keep Diagnostics and Foundation data separate.

## Application configuration

The application uses these environment variables. Fill the host, port, and password from the Diagnostics database's authorized Hostinger configuration; never commit a populated `.env` file.

```dotenv
APP_ENV=production
APP_DEBUG=false
DB_HOST=<host shown in Hostinger database details>
DB_PORT=<port shown in Hostinger database details>
DB_NAME=u382139760_avinya_diag
DB_USER=u382139760_diag_app
DB_PASS=<retrieve securely; do not put in this document>
```

Keep the production `.env` outside `public_html` (or use the application's supported `APP_ENV_FILE` configuration). Restrict file permissions to the hosting account/application. Do not paste the populated values into chat, tickets, source control, screenshots, or logs.

## Safe access options

1. **Hostinger phpMyAdmin:** open phpMyAdmin from the Diagnostics database row in hPanel. Confirm the selected database is exactly `u382139760_avinya_diag` before running any query.
2. **Application on Hostinger:** use the host and credentials already configured for the Diagnostics application; do not copy its password into this reference.
3. **Remote client:** external database access was shown as **Off**. Do not enable it broadly. If remote access is needed, have the owner approve a narrowly scoped, temporary source IP or use an approved SSH tunnel. Never expose MySQL publicly.

Before any production write, verify a fresh database backup, the selected database name, the intended row-level change, and an independent rollback path. Do not run the full `database/seeders.sql` against production: it includes fictional users and other demo records with a shared, publicly documented password.

## Verification limits

- hPanel metadata above was visible while the Diagnostics website was selected.
- Successfully opened the Diagnostics database in Hostinger phpMyAdmin (`u382139760_avinya_diag`).
- A read-only aggregate query showed: exactly one row for the owner's email; one `super_admin` role; 31 permissions; and 31 permission grants associated with that role.
- A read-only account check showed that the existing owner account is active with the `patient` role; it is not an admin account. Its password was not inspected or changed.
- On 2026-12-28, migration `2026_12_27_015_contact_phone.sql` was applied. Post-check verified `contact_phone=7447441116`, zero stale contact-FAQ rows, and one migration marker.
- The Hostinger backup page showed a latest backup dated 2026-12-27 16:16; this was observed after the database migration and before the production file hotfix. Database-user password and grants were not inspected or recorded.
- No user rows or demo seed data were added, changed, or deleted. The only database changes were the approved contact setting and migration marker; the conditional FAQ update affected zero rows.
