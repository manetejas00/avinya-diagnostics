# Hostinger Deployment Guide — Avinya Diagnostics

This application is built for **Hostinger shared hosting (Apache + PHP 8.2+ + MySQL)**. The Next.js public frontend is exported as static HTML/assets and the API is plain PHP — **no Node.js process, Docker, Redis, Composer, or VPS is required in production**. See `README.md` and `EXISTING_ARCHITECTURE.md` for the current architecture; historical Vite/SPA instructions have been removed.

---

## 1. What gets deployed

Running the release script produces:

```
hostinger-release/
├── .env.example              # -> copy to .env (outside public_html) and fill in credentials
├── README_RELEASE.txt
├── schema.sql                # MySQL schema (import first)
├── seeders.sql               # Fictional demo data (development/QA only; optional)
├── storage/                  # PRIVATE uploads (outside public_html)
│   ├── reports/
│   └── tmp/
└── public_html/              # <- upload the CONTENTS of this folder into the Diagnostics document root
    ├── index.html            # Next.js static export entry (out/)
    ├── _next/                # compiled Next.js assets
    ├── *.html                # prerendered public + admin routes
    ├── robots.txt, sitemap.xml, llms.txt  # generated SEO files (app/robots.ts, app/sitemap.ts, public/llms.txt)
    ├── .htaccess             # clean URLs, removed-route 301s, /api passthrough
    └── api/                  # Core PHP REST API
        ├── index.php         # front controller
        ├── .htaccess         # API rewrite + protection of sensitive folders/files
        ├── config/ controllers/ services/ helpers/ routes/ database/
        ├── resources/demo/    # dummy PDF template
        └── logs/             # PHP error/app logs (writable)
```

## 2. Build the release

```bash
npm install
bash deploy/build-hostinger.sh
```

This runs `npm.cmd run build` (or `npm run build`) and assembles `hostinger-release/` from `out/`, the PHP API runtime and `deploy/hostinger-public-htaccess`. The legacy `dist/` Vite output is not used.

## 3. Create the MySQL database

1. Hostinger hPanel → **Databases → MySQL Databases** → create a database and MySQL user (note: DB name, DB user, password, host — usually `localhost` or the value shown in hPanel).
2. Open **phpMyAdmin** for the database.
3. Import `schema.sql` (from the release folder).
4. **Demo/QA only:** `seeders.sql` contains fictional demo data and accounts for isolated QA databases. **Never import it into production and never publish demo credentials**; `schema.sql` includes `DROP TABLE` statements, so never run it on a populated database.

5. Generate the dummy report files for seeded reports (optional for unseeded production):
   - If you have SSH/terminal access: upload `backend/scripts/generate_demo_pdfs.php` temporarily or run it locally against the same DB and copy the resulting PDFs into `storage/reports/`.
   - For seeded QA without SSH: the seeded report files are dummy PDFs; you can omit them (downloads will return "file not available") or upload PDFs through the Admin → Reports screen after deployment.

### Existing database upgrade

If the base schema is already installed (e.g. updating an earlier deployment), do not re-import `schema.sql`. Instead import `database/migrations/2026_12_25_001_crm_schema.sql` (idempotent, adds CRM tables and permissions), then `database/migrations/2026_12_25_003_roles_test_centers.sql` **once** (adds the CRM rename, `test_center` role, `test_centers` table, `test_center_id` columns and center permissions). Optionally import `database/migrations/2026_12_25_002_crm_demo_data.sql` for fictional demo leads only when `crm_leads` is empty. The `database/migrations/` folder is included in `hostinger-release/`; the staging deploy script applies `001` on existing DBs and runs `003` automatically when `appointments.test_center_id` is missing.

### Explicit administrator account seeder (separate from demo seed data)

`backend/scripts/seed_admin_users.php` is a CLI-only tool for explicit `super_admin` and `lab_admin` identities. It does not invoke or modify `database/seeders.sql`. Never use this as broad demo seeding. Take and verify a database backup first. Prepare a JSON array in a protected file **outside the repository and every web root**, owned only by the operator (`chmod 600 /private/path/admin-users.json`). Include passwords only for new accounts or intentional password rotation; use a secure secret manager/editor, do not put secrets in command arguments, tickets, shell history, or logs, and remove the file securely after use (filesystem secure deletion is not guaranteed).

`deploy/build-hostinger.sh` packages backend runtime files but excludes `backend/scripts`; this seeder is therefore not shipped in the public release. A Hostinger production run is permissible only with verified SSH/CLI access: securely stage the seeder and its required backend runtime files outside every web root, configure a private environment file via `APP_ENV_FILE` (and keep credentials private), and use the intended local database connection from that CLI environment. Never place the script under `public_html` or expose it through HTTP. If Hostinger CLI is unavailable, do not try public HTTP or manually expose/pass database credentials; stop and arrange an approved secure CLI path. No Hostinger remote run has been verified.

Example file (replace placeholders locally; never commit it):

```json
[
  {
    "name": "Explicit operator-supplied name",
    "email": "operator-supplied@example.invalid",
    "role": "super_admin",
    "phone": "operator-supplied phone",
    "status": "active",
    "password": "operator-supplied strong password"
  }
]
```

Each entry requires `name`, `email`, and exact role (`super_admin` or `lab_admin`); `phone` and `status` are optional (`active` is the new-account default). A password is required for inserts. Dry-run is the default and performs reads only:

```sh
php backend/scripts/seed_admin_users.php /absolute/path/admin-users.json
```

Review its non-secret summary and the configured database identity. For an intentional write, after backup and explicit authorization, confirm the exact configured database name:

```sh
php backend/scripts/seed_admin_users.php /absolute/path/admin-users.json --apply --db-name=EXACT_CONFIGURED_DATABASE_NAME
```

An existing email is eligible only if it is an active, non-demo, non-deleted administrator with exactly the same role; only name and phone can be updated, while password and account state remain untouched. If `phone` is omitted on an update, its existing value is preserved. Patient, demo, deleted, inactive, and differently-roled matches are refused; no promotion, restoration, or permission changes occur. To rotate an eligible admin password, include its password and explicitly add `--rotate-password` alongside `--apply`; all its auth tokens are deleted in the same transaction. Every applied operation is audited; audit failure rolls back the transaction. The batch is rejected if it would leave no active, non-deleted Super Admin. Never run this against production without an explicitly authorized, reviewed change and verified backup.

### One-time web bootstrap for the first Super Admin

The backend also exposes the narrowly scoped API endpoint `POST /api/auth/bootstrap-super-admin` (the legacy public `/setup/super-admin` screen was removed in the Next.js redesign; there is no public bootstrap UI). This is **not** a general database editor or password-recovery bypass. It only creates a new Super Admin when no active, non-demo, non-deleted Super Admin exists; it refuses all email collisions and never updates existing users. It requires the `ADMIN_BOOTSTRAP_SECRET` environment variable to be set to a high-entropy value of at least 32 characters in the private `.env` outside `public_html`. Never put this secret in `VITE_*`, source control, a URL, or a public page. Use HTTPS only.

After the first Super Admin is created, remove/blank `ADMIN_BOOTSTRAP_SECRET` from the private environment immediately. The endpoint also closes itself once an eligible Super Admin exists. If an active Super Admin already exists but its credentials are forgotten, this endpoint will refuse creation; use the reviewed CLI seeder with the exact existing admin email and explicit password rotation, or an authorized hosting recovery process. Do not add an unauthenticated reset or generic SQL route. Bootstrap and Hostinger execution require a verified private server/CLI setup and are not authorized by this documentation alone.

## 4. Upload files

Using Hostinger **File Manager** or SFTP:

1. Upload the **contents of `public_html/`** from the release folder into the **Diagnostics-only** document root (verify the exact path before uploading; never overwrite the Foundation site's parent `public_html`). Expect `index.html`, `_next/`, prerendered `*.html` routes, `robots.txt`, `sitemap.xml`, `llms.txt`, `.htaccess` and `api/`.
2. Create a `storage` folder **one level above `public_html`** (e.g., `/home/uXXXXXXX/storage`) with subfolders `storage/reports/` and `storage/tmp/`. Upload the release's `storage/` contents there, OR simply rely on the config default (see step 5).
3. Copy `.env.example` to `.env` **one level above `public_html`** (e.g., `/home/uXXXXXXX/.env`) and edit it. Do **not** place `.env` inside `public_html/`.

If your account layout does not allow files above `public_html`, use the explicit `APP_ENV_FILE` or `STORAGE_PATH` variables, or place `.env` in `public_html/api/.env` (the API `.htaccess` denies direct web access to dot-files). The loader order is:

1. `APP_ENV_FILE` (explicit path)
2. `<account>/.env` (two levels above `public_html/api` — recommended)
3. `public_html/.env` (one level above `api`)
4. `public_html/api/.env`

## 5. Configure `.env` (production example)

```env
APP_ENV=production
APP_DEBUG=false
APP_TIMEZONE=Asia/Kolkata

DB_HOST=localhost
DB_PORT=3306
DB_NAME=uXXXXXXX_avinya
DB_USER=uXXXXXXX_avinya
DB_PASS=your-strong-password

# Optional. Leave blank to auto-use <account>/storage when API lives in public_html/api.
# Set explicitly if your layout differs:
# STORAGE_PATH=/home/uXXXXXXX/storage

TOKEN_TTL_DAYS=7

# Production is same-origin; CORS list can be left empty or set to your HTTPS domain.
CORS_ALLOWED_ORIGINS=
PAYMENT_MODE=disabled
PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=false

MAX_REPORT_UPLOAD_BYTES=5242880
```

When `STORAGE_PATH` is blank and the API is located at `<account>/public_html/api`, config automatically selects `<account>/storage`. This keeps uploaded reports outside the public web root.

## 6. Permissions

- Directories: `755`; files: `644`.
- Ensure these are writable by PHP:
  - `<account>/storage/reports` and `<account>/storage/tmp` (private report storage)
  - `public_html/api/logs` (application/PHP error logs)
- If using Hostinger File Manager, set folder permissions to `755` (or `775` on some accounts).

## 7. Apache rewrite configuration

### `public_html/.htaccess` (template: `deploy/hostinger-public-htaccess`)
- Serves `/api/*` through the PHP API directory.
- Permanently redirects removed public URLs (`/login`, `/register`, `/book`, `/cart`, `/track`, `/account/*`) to `/` with `301`; admin routes are unaffected.
- Maps clean URLs to exported `*.html` files (`/tests` → `/tests.html`, `/mri-scan` → `/mri-scan.html`, `/admin/login` → `/admin/login.html`).
- Redirects `.html` requests to clean URLs and serves `404.html` for unknown paths.
- Sets security headers, admin `noindex`, and denies dot-files and source/tooling folders.

### `public_html/api/.htaccess`
- Routes non-file requests to `index.php` (front controller).
- Blocks direct access to `storage/`, `scripts/`, `logs/`, `config/`, `database/`, dotfiles, `.sql`, `.log`, `.md`, `composer.*`, `package.json`.

> `mod_rewrite` is enabled by default on Hostinger. If `AllowOverride` is restricted, use Hostinger's panel or contact support; Hostinger shared plans normally support `.htaccess`.

## 8. HTTPS & environment

- Enable free **SSL** in Hostinger hPanel (Let's Encrypt) and enforce HTTPS redirect.
- Set `APP_ENV=production` and `APP_DEBUG=false` so errors are never exposed to visitors.
- Confirm `config('app.env')`/storage paths via a quick `/api/health` call (returns JSON, no secrets).

## 9. Post-deployment verification checklist

1. Open `https://yourdomain.com/` — homepage loads with the public service navigation (Home, Diagnostic Tests, Cancer Screening, Health Packages, Eye Care, Insurance & Assistance, About Us) and no login/register/booking UI.
2. Refresh deep links such as `/tests`, `/mri-scan`, `/ct-scan`, `/services`, `/admin/login` — clean URL rewrite works (no Apache 404).
3. Request a removed public URL such as `/login` or `/book` — returns `301` to `/`.
4. `https://yourdomain.com/api/health` → `{ "success": true, ... }`; `/robots.txt` and `/sitemap.xml` are the generated files from `app/robots.ts` and `app/sitemap.ts`.
5. Public pages: Diagnostic Tests, Cancer Screening, Health Packages, Eye Care, Insurance & Assistance, Consultation, Service Areas, MRI Scan (Coming Soon), CT Scan (Coming Soon), FAQs, Contact, About Us, Avinya Care Foundation. Verify enquiry buttons are labelled `Call to enquire` (or `Enquire on WhatsApp` only if the verified Diagnostics number is configured).
6. Staff admin login (`/admin/login`) → authorized staff can reach `/admin`; unauthorized users are redirected to the staff sign-in; no public patient registration or account routes exist.
7. Confirm private report storage is **not** publicly reachable (e.g. `https://yourdomain.com/api/storage/reports/...` must be 403/404).
8. Check `public_html/api/logs/` for errors; confirm no stack traces are shown to visitors.
9. Do **not** import demo seed data or use demo credentials on production.

## 10. Updating the application later

1. Run `bash deploy/build-hostinger.sh` locally.
2. Upload the new `public_html/` contents (preserve `.env` and `storage/`).
3. If schema changed, apply the migration SQL via phpMyAdmin.
4. Clear any Hostinger/CDN caching if enabled (Hostinger has "Cache Manager" for static caching; exclude `/api/*`).

## 11. Backups

- Use Hostinger hPanel backups for files + database; additionally export MySQL periodically via phpMyAdmin.
- Keep `<account>/storage/reports` and `<account>/.env` backed up separately (never in a public web folder).

## 12. Troubleshooting

| Symptom | Check |
|---|---|
| `/api/health` returns 404 | Confirm `public_html/api/index.php` and both `.htaccess` files uploaded; `mod_rewrite` enabled; `AllowOverride` allows rewrite |
| 500 + "Database connection failed" | DB credentials/host in `.env`; MySQL user has privileges on the DB; `pdo_mysql` extension enabled |
| API calls return HTML/404 under `/api` | Root `.htaccess` missing or its `RewriteRule ^api(/.*)?$ - [L]` line removed; API `.htaccess` missing |
| Refreshing `/tests`, `/mri-scan` or `/admin/login` shows Apache 404 | Root `.htaccess` clean-URL rule missing or exported `*.html` files not uploaded |
| `/login`, `/book`, `/cart` return 200 instead of redirecting | Root `.htaccess` 301 rules for removed public URLs missing |
| Report upload fails | PHP upload limits (`upload_max_filesize`, `post_max_size` ≥ 5 MB), `storage/reports` writable, `fileinfo` extension enabled |
| Report uploads succeed but download 404 | Files missing in `STORAGE_PATH/reports`; check `STORAGE_PATH` value and permissions |
| Staff admin 401 after deploy | Confirm HTTPS, same-origin API and valid staff bearer token; public login routes are intentionally removed |
| CSS/JS stale after update | Hostinger static cache; purge cache; Next.js assets are content-hashed under `_next/static` |
| Emails not sent | This build uses in-app notifications only; no email/SMS service is configured |

## 13. Hosting requirements summary

- PHP **8.2 or newer** with `pdo_mysql`, `fileinfo`, `mbstring`, `json` (enabled by default on Hostinger).
- MySQL 8.x (or MariaDB 10.4+ with InnoDB, utf8mb4).
- Apache with `mod_rewrite` and `.htaccess` support.
- Writable `storage/` + `api/logs/` folders.
- No Node.js daemon, Docker, Redis, Composer, or VPS required in production.

## 14. Staging deployment on a Hostinger subdomain (GitHub Actions)

Staging runs on the same shared-hosting stack: a Hostinger subdomain points to `/home/<user>/domains/<subdomain>/public_html`, with a **separate MySQL database** and its own `.env`/`storage` beside `public_html` (never inside it).

### 14.1 One-time Hostinger hPanel setup

1. **MySQL database** (hPanel → Databases → MySQL Databases): create a new database + user (e.g. `uXXXXXX_avinya_staging` / `uXXXXXX_avinya_stg`) with a strong password; note the **DB name, DB user, DB password** (host is `localhost`, port `3306`).
2. **Staging subdomain** (hPanel → Domains → Subdomains): create a subdomain (e.g. `staging.example.com` or `diagnostics.test.example.com`) and ensure its document root is `domains/<subdomain>/public_html`. Note the **public URL** and the **domain root path** (`/home/<user>/domains/<subdomain>`).
3. Enable SSL (Let's Encrypt) for the subdomain and wait until HTTPS is active.
4. Do not reuse production DB credentials or another project's database.

### 14.2 Deploy with the script

```bash
export HOSTINGER_SSH_HOST="<hostinger-ssh-ip>"
export HOSTINGER_SSH_USER="<hostinger-ssh-user>"
export HOSTINGER_SSH_PORT="65002"
export STAGING_ROOT="/home/<user>/domains/<subdomain>"
export STAGING_URL="https://<subdomain>"
export DB_NAME="<staging-db-name>"
export DB_USER="<staging-db-user>"
export DB_PASS="<staging-db-password>"

bash deploy/deploy-hostinger-staging.sh
```

The script builds `hostinger-release/`, uploads it over SSH/SCP, creates the remote `.env` once (preserved on later deploys unless `STAGING_FORCE_ENV=true`), and on an empty **isolated staging** database imports `schema.sql` + fictional `seeders.sql` (disable with `STAGING_SEED_DEMO=false` before creating the DB if you want an empty staging instance; never run against production). On later deploys it applies the idempotent CRM migration. It swaps `public_html` with a previous-release rollback copy, adds `noindex` for staging (disable with `STAGING_NOINDEX=false`), smoke-tests `/api/health`, `/`, and `/api/public/meta`, and rolls back `public_html` if health fails.

### 14.3 Git auto-deploy (GitHub Actions)

`.github/workflows/deploy-staging.yml` deploys staging on every push to `main` (and via **Run workflow**). Add these repository **Secrets** (Settings → Secrets and variables → Actions → Secrets):

| Secret | Value |
|---|---|
| `HOSTINGER_SSH_HOST` | Hostinger SSH host/IP |
| `HOSTINGER_SSH_USER` | Hostinger SSH user |
| `HOSTINGER_SSH_PORT` | `65002` |
| `HOSTINGER_SSH_PRIVATE_KEY` | Private SSH key authorized in hPanel → SSH Access |
| `STAGING_ROOT` | `/home/<user>/domains/<subdomain>` |
| `STAGING_URL` | `https://<subdomain>` |
| `STAGING_DB_NAME` | Staging MySQL database name |
| `STAGING_DB_USER` | Staging MySQL user |
| `STAGING_DB_PASS` | Staging MySQL password |

Then add the repository **Variable** `STAGING_ENABLED` = `true` (Settings → Secrets and variables → Actions → Variables). Until it is set to `true`, the workflow is skipped so pushes never produce failing checks. Staging may import fictional seed data and is marked `noindex`; never promote staging/demo accounts, credentials or records to production, and do not publish demo passwords in documentation.

Set the repository **About → Website** field (GitHub repo homepage) to the staging `STAGING_URL` so reviewers can open the live staging build directly from the repository page.
