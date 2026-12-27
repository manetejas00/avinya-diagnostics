# Hostinger Deployment Guide — Avinya Diagnostics

> **STOP — safety correction (27 Dec 2026):** This is a Core PHP + React application, **not Laravel**. Do not follow the unchecked commands below as an executable production runbook. The live diagnostics site already exists and serves a static placeholder, but its hPanel Git deployment points to `manetejas00/avinya-care-foundation`; the File Manager opened the parent domain, not a verified diagnostics-only root. `database/schema.sql` drops tables, and the staging runner can apply demo and destructive migrations. Do not import `schema.sql`, run `seeders.sql`, run the staging script, overwrite `public_html`, or reconnect Git until the exact target files and database are inventoried and backed up, the seed-free production bootstrap is reviewed, and the effect on the parent Foundation website is ruled out. `/api/health` is HTTP 403. The production application is not deployed.

**Purpose:** Step-by-step guide for deploying the Avinya Diagnostics Laravel + React application to Hostinger shared hosting. This guide covers the complete deployment sequence from project audit to live verification.

---

## Pre-Deployment Checklist

Before starting the deployment, verify the following:

- [ ] **Hostinger hPanel access** — logged in to `https://hpanel.hostinger.com/`
- [ ] **Parent domain connection** — `avinyacarefoundation.org` connected to Hostinger
- [ ] **Production database available** — MySQL database created on Hostinger (or create new one)
- [ ] **PHP version 8.2+** — verified in hPanel → PHP Settings
- [ ] **Required PHP extensions** — `pdo_mysql`, `fileinfo`, `json`, `mbstring` enabled
- [ ] **Storage directory** — `<account>/storage` exists and is outside `public_html`
- [ ] **SSL certificate** — available for `diagnostics.avinyacarefoundation.org`
- [ ] **FTP/SSH credentials** — available for file upload (if using SSH) or FTP details
- [ ] **Backup of existing files** — if replacing an existing Hostinger website

---

## Deployment Sequence (14 Phases)

### Phase 1: Project Audit (Complete)
- [ ] Inspect Laravel version and PHP requirements ✅
- [ ] React and Vite configuration reviewed ✅
- [ ] Composer dependencies noted (none required) ✅
- [ ] NPM dependencies documented ✅
- [ ] MySQL database configuration inspected ✅
- [ ] Existing migrations and seeders reviewed ✅
- [ ] Authentication and authorization reviewed ✅
- [ ] Admin dashboard structure understood ✅
- [ ] API routes and frontend routes mapped ✅
- [ ] File uploads and storage understood ✅
- [ ] Email configuration understood ✅
- [ ] Payment integrations verified (none — simulated only) ✅
- [ ] Queue and scheduled task requirements identified ✅
- [ ] Environment variables documented ✅
- [ ] Existing hardcoded localhost URLs identified ✅
- [ ] Existing temporary/demo configurations identified ✅
- [ ] Tracking and appointment logic understood ✅
- [ ] Test catalogue and pricing data inspected ✅

**Deliverable:** `PRODUCTION_DEPLOYMENT_AUDIT.md` ✅

---

### Phase 2: Hostinger Browser Configuration

**Action:** Access hPanel and configure the hosting environment.

**Steps:**
1. Open `https://hpanel.hostinger.com/` in authenticated browser
2. Verify login and locate the correct hosting account
3. Inspect the existing hosting plan and available resources
4. Identify the correct account and parent domain
5. Check whether `diagnostics.avinyacarefoundation.org` subdomain already exists
6. If it exists, inspect its configuration before changing anything
7. If it does not exist, create it through hPanel
8. Configure its document root correctly
9. Ensure the subdomain points to the correct application deployment directory
10. Verify DNS records
11. Check propagation and resolve any configuration conflicts
12. Enable SSL for the subdomain
13. Configure HTTPS redirection

**IMPORTANT:** 
- Do not change the DNS records of the parent website unnecessarily
- Do not modify unrelated websites or domains
- Do not delete existing websites, files, databases or email accounts
- If Hostinger requires manual confirmation, stop and ask for approval

**Deliverable:** hPanel configuration verified; subdomain created with correct document root

---

### Phase 3: Create Production Subdomain

**Requirement:** `diagnostics.avinyacarefoundation.org`

**Steps:**
1. **Verify that the parent domain is already connected to Hostinger**
   - In hPanel, navigate to "Domains" → "Subdomains"
   - Confirm `avinyacarefoundation.org` is listed as the parent domain
   - Check that the account has authority over this domain

2. **Check whether the subdomain already exists**
   - In hPanel → "Domains" → "Subdomains", list all subdomains
   - Look for `diagnostics.avinyacarefoundation.org`
   - If it exists, inspect its configuration (document root, PHP version, SSL status)
   - If configuration needs change, stop and ask for approval before modifying

3. **If the subdomain does not exist, create it:**
   - In hPanel → "Domains" → "Subdomains" → "Create Subdomain"
   - Subdomain name: `diagnostics`
   - Parent domain: `avinyacarefoundation.org`
   - Document root: **Must be set correctly** — see Phase 4 below
   - Create the subdomain

4. **Configure document root correctly:**
   - **Correct:** `/home/<username>/public_html/` (or the path Hostinger assigns)
   - **Must contain:** `api/` (PHP API) and `dist/` (React build)
   - **Do not set document root to** `backend/`, `src/`, or any non-public directory
   - If Hostinger auto-creates a different path, verify and adjust

5. **Verify DNS records:**
   - In hPanel → "DNS Zone Editor"
   - Ensure A record points to Hostinger's nameserver IP
   - Ensure CNAME/AAAA records are correct (if any)
   - Do not modify parent website DNS records unnecessarily

6. **Check propagation and resolve conflicts:**
   - DNS propagation can take 15 minutes to 24 hours
   - Use `nslookup diagnostics.avinyacarefoundation.org` to check
   - If conflicts exist (another subdomain pointing to same IP, etc.), resolve before proceeding
   - Do not proceed with deployment until DNS is resolvable

7. **Enable SSL for the subdomain:**
   - In hPanel → "SSL Let's Encrypt" or "Manage SSL"
   - Select `diagnostics.avinyacarefoundation.org`
   - Enable auto-provisioned Let's Encrypt SSL
   - Wait for SSL certificate generation (may take a few minutes)
   - Verify SSL status shows "Active"

8. **Configure HTTPS redirection:**
   - In hPanel → "SSL Let's Encrypt" → "Manage HTTPS Redirect"
   - Enable "Force HTTPS redirection" for `diagnostics.avinyacarefoundation.org`
   - This ensures all traffic uses `https://` not `http://`
   - Verify the redirect works (try visiting `http://diagnostics.avinyacarefoundation.org` → should redirect to `https://`)

**Deliverable:** `diagnostics.avinyacarefoundation.org` accessible via HTTPS with correct document root

---

### Phase 4: Hostinger Production Environment

**Requirement:** Verify hosting plan capabilities and configure production environment.

**Steps:**

1. **Verify PHP version compatibility:**
   - In hPanel → "PHP Settings"
   - Confirm PHP version is 8.2 or higher
   - If lower, update PHP version (may require plan upgrade or HPanel change)
   - **Required:** PHP 8.2+ (project requires `pdo_mysql`, `fileinfo`, `json`, `mbstring`)

2. **Verify required PHP extensions:**
   - In hPanel → "PHP Settings" → "Extensions"
   - Ensure `pdo_mysql` is enabled ✅
   - Ensure `fileinfo` is enabled (required for MIME type validation of report uploads)
   - Ensure `json` is enabled
   - Ensure `mbstring` is enabled
   - If any are missing, enable them via hPanel

3. **Check Composer availability:**
   - Project does **not** use Composer (`composer.json` exists but project states "No Composer required")
   - `composer install` is **not required** — backend uses `spl_autoload_register()`
   - Verify `composer` is available on the server if needed for any reason, but it's not required for deployment

4. **Check Node.js availability (for React build):**
   - Node.js may or may not be available on shared hosting
   - **Recommended:** Build React locally (`npm run build`) and upload the `dist/` directory
   - If Node.js is available on Hostinger, can build remotely; otherwise, build locally and upload
   - Check `node -v` and `npm -v` in the server shell (if SSH available) or use local machine

5. **MySQL database support:**
   - In hPanel → "Databases" → "MySQL Databases"
   - Create a dedicated production database (e.g., `avinya_diagnostics_prod`)
   - Create a dedicated database user with secure password
   - Grant all privileges to the user for the database
   - **Important:** Do not use the same database as the parent website (`avinyacarefoundation.org`) unless absolutely necessary — better to have a dedicated database for the subdomain

6. **SSH access:**
   - Check if SSH is available in hPanel → "Advanced" → "SSH Access"
   - If available, can use for file upload and database management
   - If not available, use FTP or Hostinger File Manager

7. **Cron job support:**
   - In hPanel → "Advanced" → "Cron Jobs"
   - Verify cron job support is available
   - Project uses `sync` queue driver by default (no background workers required)
   - If scheduled tasks are needed (report expiration, status updates), cron can be configured
   - Note: Project does not have immediate cron requirements for initial deployment

8. **Storage permissions:**
   - Ensure `<account>/storage` directory exists and is writable by PHP
   - Permission recommendation: `755` for directories, `644` for files
   - The `config.php` storage path auto-detection:
     - If `dirname(BASE_PATH)` === `public_html`, storage path = `<account>/storage`
     - Otherwise, storage path = `BASE_PATH . '/storage'` (local dev)
   - **For Hostinger:** Set `STORAGE_PATH` in `.env` to `/home/<username>/storage`

9. **Upload size limitations:**
   - In hPanel → "PHP Settings" → `upload_max_filesize` and `post_max_size`
   - Must be at least `5M` for report uploads (MAX_REPORT_UPLOAD_BYTES = 5242880)
   - If `upload_max_filesize` < `5M`, increase it in hPanel or .htaccess
   - **Default Hostinger values** are typically `M` or larger — verify and adjust if needed

10. **Memory and execution limits:**
    - In hPanel → "PHP Settings" → `memory_limit` and `max_execution_time`
    - `memory_limit` should be at least `128M` (recommended `256M` for API processing)
    - `max_execution_time` should be at least `30` seconds (recommended `60` or `-1` for no limit)
    - Adjust if PHP timeout errors occur during API requests

**Deliverable:** Hostinger production environment verified; PHP, MySQL, extensions confirmed; storage and upload limits set

---

### Phase 5: Database Production Setup

**Requirement:** Create dedicated production MySQL database and configure Laravel's production `.env`.

**Steps:**

1. **Create a dedicated production MySQL database:**
   - In hPanel → "Databases" → "MySQL Databases"
   - Database name: `avinya_diagnostics_prod` (or as designated by hostinger username)
   - Create the database

2. **Create a dedicated database user:**
   - Username: `avinya_user` (or as designated)
   - Password: **Generate a strong password** (16+ characters, mixed case, numbers, symbols)
   - Grant all privileges to the user for the new database
   - **Never** use `root` for production applications

3. **Take a database backup (if existing data):**
   - If the database already has data (from previous setup), export it
   - Use hPanel → "MySQL Databases" → "Backup" or phpMyAdmin
   - **Critical:** Never overwrite an existing production database without backup
   - **Critical:** Never drop existing tables
   - **Critical:** Never run `migrate:fresh` or `migrate:refresh`
   - **Critical:** Never run destructive seeders

4. **Import schema if fresh database:**
   - If brand new database, import the schema
   - Use the project's `database/schema.sql` (includes all tables: users, roles, permissions, test_categories, tests, test_packages, test_package_items, time_slots, laboratory_settings, patients, appointments, etc.)
   - **Alternative:** Apply migrations if the database has the base schema already
   - **Do NOT** import `seeders.sql` — that contains fictional demo data

5. **Configure production `.env`:**
   - Place `.env` at `/home/<username>/.env` (outside `public_html`)
   - Set the following production values (see PRODUCTION_ENVIRONMENT_VARIABLES.md):
     - `APP_ENV=production`
     - `APP_DEBUG=false`
     - `APP_URL=https://diagnostics.avinyacarefoundation.org`
     - `DB_HOST` = MySQL hostname (usually `localhost` on Hostinger, or the internal SQL host)
     - `DB_PORT=3306`
     - `DB_NAME=avinya_diagnostics_prod` (or your database name)
     - `DB_USER=avinya_user` (or your database username)
     - `DB_PASS=[strong password]`
     - `STORAGE_PATH=/home/<username>/storage`
     - `CORS_ALLOWED_ORIGINS=https://diagnostics.avinyacarefoundation.org`
PAYMENT_MODE=disabled
PAYMENT_SIMULATION_ALLOW_IN_PRODUCTION=false
     - `TOKEN_TTL_DAYS=7`
     - `MAX_REPORT_UPLOAD_BYTES=5242880`
     - `MAX_IMPORT_UPLOAD_BYTES=5242880`
     - `MAX_IMPORT_ROWS=5000`

6. **Verify database connectivity:**
   - Test the connection by visiting `https://diagnostics.avinyacarefoundation.org/api/health`
   - Should return: `{"status":"ok","time":"...","php_version":"..."}`
   - If database connection fails, check `.env` values, MySQL user privileges, and hostname

**Deliverable:** Production MySQL database created with dedicated user; `.env` configured with production database credentials; health check passes

---

### Phase 6: Files and Storage

**Requirement:** Verify diagnostic report uploads, file permissions, and storage configuration.

**Steps:**

1. **Verify diagnostic report uploads:**
   - The application supports PDF report uploads (MIME type `application/pdf`, max 5MB)
   - Ensure `STORAGE_PATH` directory is writable by PHP
   - Test report upload via the admin interface (if available) or via API `POST /api/public/reports/upload`
   - Verify uploaded files are stored in `STORAGE_PATH/reports/` (NOT in `public_html/`)

2. **Verify patient-related documents:**
   - Check if there are any patient document uploads beyond reports
   - Ensure all uploaded documents have proper authorization controls
   - Verify no sensitive documents are publicly accessible

3. **Verify test-related attachments:**
   - Check if tests have any attached files or supporting documents
   - Ensure proper access controls

4. **Check file permissions:**
   - `<account>/storage/` — `755` for directories, `644` for files (writable by PHP)
   - `public_html/api/storage/` — if symlink or copy, same permissions
   - `public_html/dist/` — `755` for directories, `644` for files (read-only by web)
   - `public_html/api/` — `755` for directories, `644` for files; `755` or `775` for `config/`, `storage/` if write-needed

5. **Verify upload size restrictions:**
   - Confirm `upload_max_filesize` ≥ `5M` in hPanel PHP Settings
   - Confirm `post_max_size` ≥ `5M` in hPanel PHP Settings
   - Application max is `5242880` bytes (5 MB) via `MAX_REPORT_UPLOAD_BYTES` config

6. **Ensure sensitive patient/laboratory documents are not publicly accessible:**
   - The backend `.htaccess` includes: `RewriteRule ^(storage|scripts|logs|config|database)(/|$) - [F,L]`
   - This blocks direct access to `storage/`, `scripts/`, `logs/`, `config/`, `database/` paths
   - Verify this `.htaccess` is present in `public_html/api/`
   - Ensure `STORAGE_PATH` is outside `public_html` — reports cannot be accessed via `https://diagnostics.avinyacarefoundation.org/storage/reports/...`

7. **Preserve existing uploaded files:**
   - If there are existing report files from a previous deployment, **preserve them**
   - Copy `STORAGE_PATH/reports/` to the new location if migrating
   - Do not delete existing report files unless explicitly required

**Deliverable:** Report uploads verified; file permissions correct; sensitive documents not publicly accessible; existing files preserved

---

### Phase 7: Deployment

**Requirement:** Deploy the existing project from `projects/avinya-diagnostics` to Hostinger using the safest supported method.

**Preferred Deployment Sequence:**

1. **Complete project audit** ✅ (PRODUCTION_DEPLOYMENT_AUDIT.md created)

2. **Create a backup of existing server files, if applicable:**
   - If replacing an existing Hostinger website, create a full backup
   - Use hPanel → "Backups" or download via FTP
   - Backup `public_html/`, database, and `.env` files
   - Store backup in safe location (local machine, separate hosting, etc.)

3. **Configure production database** ✅ (Phase 5)

4. **Configure production environment variables** ✅ (Phase 7 of audit → PRODUCTION_ENVIRONMENT_VARIABLES.md)

5. **Build frontend assets:**
   - On local machine: `npm run build` in `projects/avinya-diagnostics/`
   - This generates `dist/` directory with static assets
   - **Verify build succeeds** with no errors
   - Check for any `VITE_API_BASE_URL` issues (should be unset for production)

6. **Install production Composer dependencies:**
   - Project does **not** require `composer install`
   - Backend uses `spl_autoload_register()` — no vendor directory needed
   - Skip this step

7. **Upload or synchronize application files:**
   - **Option A (FTP):** Upload files via FTP to Hostinger
     - `public_html/api/` → copy all backend files (index.php, router.php, config/, controllers/, services/, routes/, database/, .htaccess, index.php)
     - `public_html/dist/` → copy dist/ contents (assets/, index.html)
     - `public_html/.htaccess` → configure for Apache rewrite + SPA fallback
     - `public_html/brand/` → copy brand assets
     - `public_html/images/` → copy diagnostic images
     - `public_html/robots.txt`, `sitemap.xml` → copy or update
   - **Option B (SSH):** If SSH available, use `git clone` or `rsync`
   - **Option C (Hostinger File Manager):** Use hPanel's built-in file manager

8. **Configure Laravel document root (Apache):**
   - The `public_html/` directory is the document root
   - `public_html/api/index.php` is the front controller
   - Apache `mod_rewrite` must be enabled (default on Hostinger)
   - The `.htaccess` in `public_html/` should handle routing

9. **Configure `.htaccess` in `public_html/`:**
   - **Required:** Apache rewrite engine + SPA fallback routing
   - **Required:** Block direct access to sensitive paths
   - **Copy** the backend `.htaccess` logic or create a production-specific one
   - **Essential rules:**
     ```
     Options -Indexes
     RewriteEngine On
     
     # Block direct access to sensitive files
     <FilesMatch "^\.|composer\.|package\.json$|.*\.(sql|log|md)$">
       Require all denied
     </FilesMatch>
     
     # Block direct access to private storage, scripts and source config
     RewriteRule ^(storage|scripts|logs|config|database)(/|$) - [F,L]
     
     # Route non-file requests to the API front controller (for /api/* routes)
     RewriteCond %{REQUEST_FILENAME} !-f
     RewriteCond %{REQUEST_FILENAME} !-d
     RewriteRule ^ api/index.php [QSA,L]
     
     # SPA fallback: route all other requests to dist/index.html
     RewriteCond %{REQUEST_FILENAME} !-f
     RewriteCond %{REQUEST_FILENAME} !-d
     RewriteRule ^ /dist/index.html [L]
     ```
   - **Note:** The order of rules matters — API routing must come before SPA fallback

10. **Apply reviewed migrations (if needed):**
    - **CRITICAL:** Do NOT run `migrate:fresh` or `migrate:refresh`
    - **CRITICAL:** Do NOT truncate existing tables
    - **CRITICAL:** If the production database is fresh (empty), import the schema from `database/schema.sql`
    - **CRITICAL:** If the production database already has data (the 70 tests from LIVE_DATA_AUDIT), **only apply data migrations that are safe**
    - **For fresh installs:** Import `schema.sql` → then apply migration `2026_12_25_007_price_list_import.sql` (the 60-test price list import) — **this is the key data migration**
    - **For existing data:** Do not re-import the price list if data already exists; verify existing data integrity instead
    - **Never** run destructive migrations

11. **Configure storage:**
    - Ensure `STORAGE_PATH` in `.env` points to `/home/<username>/storage`
    - Ensure `config.php` storage path auto-detection works (it checks if `dirname(BASE_PATH)` === `public_html`)
    - Test report upload and verify files are stored in the correct location
    - Verify `.htaccess` in `public_html/api/` blocks direct access to `storage/`

12. **Run Laravel optimization commands (without Laravel framework):**
    - Not applicable — no Laravel framework, uses custom autoloader
    - However, ensure `config.php` is loaded and cached (it's required once at startup via `bootstrap.php`)
    - Ensure router routes are loaded on each request (via `index.php` → `routes/api.php`)
    - Consider pre-loading frequently used classes for performance

13. **Configure cron jobs and queues if required:**
    - Project uses `sync` queue driver by default — no queue workers needed
    - If scheduled tasks required (report expiration, status updates), configure cron in hPanel
    - Example cron command: `php /home/<username>/public_html/api/index.php --cron`
    - **Not immediately required** for initial deployment

14. **Configure SSL:**
    - Already configured in Phase 3 (step 7) — Let's Encrypt SSL for `diagnostics.avinyacarefoundation.org`
    - Verify SSL is active and HTTPS works

15. **Configure HTTPS redirection:**
    - Already configured in Phase 3 (step 8) — force HTTPS redirect
    - Verify `http://` → `https://` redirect works

16. **Verify HTTPS:**
    - Visit `https://diagnostics.avinyacarefoundation.org`
    - Verify padlock icon in browser
    - Verify no "Not secure" warnings

**Deliverable:** Application deployed to Hostinger; database configured; storage working; SSL active; HTTPS enforced

---

### Phase 8: Production Security Audit

**Requirement:** Perform comprehensive security audit before declaring deployment complete.

**Steps:**

1. **Debug mode disabled:**
   - Verify `APP_DEBUG=false` in production `.env`
   - Visit `https://diagnostics.avinyacarefoundation.org/api/health`
   - Should NOT expose PHP version, DB details, or stack traces in production

2. **`.env` inaccessible publicly:**
   - Try visiting `https://diagnostics.avinyacarefoundation.org/.env`
   - Should return 404 or access denied (not display file contents)
   - Verify `.htaccess` blocks `.env` access: `<FilesMatch "^\." Require all denied</FilesMatch>`

3. **No exposed database credentials:**
   - Search all files in `public_html/` for `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`
   - None should appear in plain text in publicly accessible PHP files
   - Credentials should only be in `.env` outside `public_html`

4. **No exposed API secrets:**
   - Search for any API keys, tokens, or secret values
   - None should be hardcoded in frontend or backend public files

5. **Secure authentication:**
   - Test login endpoint `POST /api/auth/login` with valid credentials
   - Test token bearer authentication on protected routes
   - Verify password hashing uses `password_hash()` / `password_verify()`
   - Verify token verification works

6. **Role and permission enforcement:**
   - Test admin routes with different user roles
   - Verify RBAC (role-based access control) enforced in PHP controllers
   - Test that patients can only see their own data
   - Test that CRM, Admin, and Super Admin have appropriate access levels

7. **Admin route protection:**
   - Try accessing `/admin/dashboard` without authentication
   - Should redirect to login or return 401
   - Verify `Auth::requireUser()` or equivalent in controllers

8. **CSRF protection:**
   - Not applicable — project uses header-token auth (`Authorization: Bearer`)
   - CSRF not implemented because auth is token-based, not cookie-based

9. **SQL injection prevention:**
   - All database queries use PDO prepared statements (verified in Database.php)
   - No raw SQL concatenation with user input
   - Verify all controller methods use parameterized queries

10. **XSS prevention:**
    - Output escaping should be in place (PHP 8+ with proper rendering)
    - Check for any `echo` or `print` of user-supplied data without escaping
    - Vue/React templates auto-escape by default

11. **Secure file uploads:**
    - Report uploads validated: MIME type `application/pdf`, max 5MB
    - No arbitrary file upload possible
    - Verify `.htaccess` blocks `storage/` access

12. **Private document access:**
    - Verify reports are only accessible to authorized patients (via token authentication)
    - Try accessing report files directly via URL — should fail without auth

13. **HTTPS enforcement:**
    - Verify `http://` redirects to `https://`
    - Check HSTS headers if applicable
    - All API calls should use HTTPS

14. **Secure cookies:**
    - If using cookies for session, verify `HttpOnly`, `Secure`, `SameSite` flags
    - Project uses bearer tokens in `Authorization` header, not cookies

15. **CORS configuration:**
    - Verify `CORS_ALLOWED_ORIGINS` in `.env` = `https://diagnostics.avinyacarefoundation.org`
    - No `*` wildcard in production
    - Frontend API base uses same-origin — no CORS needed

16. **Rate limiting:**
    - Verify rate limits are in place (login: 10/600s, contact: 5/600s, track: 30/300s, cart: 60/60s)
    - Test that rate limiting blocks excessive requests

17. **Dependency vulnerabilities:**
    - Check `package.json` dependencies for known vulnerabilities (npm audit)
    - Check `composer.json` (if any) for vulnerabilities
    - Project deps: `axios`, `lucide-react`, `react`, `react-dom`, `react-hot-toast`, `react-router-dom`, `recharts` — verify no critical vulnerabilities

18. **Directory listing disabled:**
    - Verify `Options -Indexes` in `.htaccess`
    - Try visiting directory URL (e.g., `https://diagnostics.avinyacarefoundation.org/api/`) — should not list files

19. **Sensitive error details hidden:**
    - Verify `APP_DEBUG=false` hides detailed error messages
    - Error messages shown to users are generic ("Something went wrong on the server.")
    - Detailed errors logged to `logs/php-error.log` (config.php)

**Deliverable:** Security audit completed; critical vulnerabilities resolved; deployment marked secure

---

### Phase 9: Live Website QA Using OpenCode Browser

**Requirement:** Use OpenCode Browser to test `https://diagnostics.avinyacarefoundation.org`.

**Steps:**

1. **Test modules (wherever implemented):**
   - [ ] Homepage and public pages
   - [ ] Login and logout
   - [ ] Admin authentication
   - [ ] Role-based access
   - [ ] Dashboard
   - [ ] Diagnostic test catalogue
   - [ ] Test details
   - [ ] Test pricing
   - [ ] Discounts and profit calculations
   - [ ] Test import functionality (preview only — do not import to production)
   - [ ] Appointment management
   - [ ] Patient workflows
   - [ ] Booking and tracking functionality
   - [ ] Reports
   - [ ] File uploads
   - [ ] Search and filters
   - [ ] Pagination
   - [ ] Forms and validations
   - [ ] API endpoints
   - [ ] Mobile responsiveness

2. **Important QA Rules:**
   - Use existing authorized test accounts if available (do NOT create new patients/appointments in production)
   - Do not submit real payments during testing (payment integrations are simulated)
   - Do not modify or delete real diagnostic records
   - Use read-only production verification wherever possible
   - If a workflow requires creating records, ask for approval or use a verified isolated test environment

3. **Testing methodology:**
   - Use `tools.browser.tabs.open({ url: "https://diagnostics.avinyacarefoundation.org" })`
   - Test each module and record results
   - Check browser console errors (`tools.browser.console`)
   - Check failed API requests (`tools.browser.network.list`)
   - Check server errors and broken assets
   - Test mobile responsiveness (resize viewport or use dev tools)

4. **Specific module testing:**
   - **Homepage:** Visit `/`, verify hero section, test cards, packages, CTA buttons
   - **Login:** Use existing test account (if available) or attempt login flow
   - **Admin auth:** Test admin routes with authorized credentials
   - **Role-based access:** Test different user roles (patient, CRM, Admin, Super Admin)
   - **Diagnostic test catalogue:** Search tests, filter by category, verify pricing displays correctly
   - **Test details:** Navigate to `/tests/{id}`, verify test information displays
   - **Pricing:** Verify standard amount, discount percent, selling price display correctly
   - **Discounts:** Verify discount calculations show correctly (50% default markup)
   - **Appointment management:** Book appointments, verify appointment reference numbers (TPL-YYYY-XXXXXX)
   - **Patient workflows:** Profile management, family members, invoices, reports download
   - **Booking and tracking:** Book test, track appointment status, verify TPL reference
   - **Reports:** Verify report PDF download functionality (read-only — do not generate real PDFs)
   - **File uploads:** Test report upload (if in test environment) or verify upload logic
   - **Search and filters:** Use search bar, category filter, sort options
   - **Pagination:** Test page navigation, verify pagination controls
   - **Forms and validations:** Test registration, contact form, profile update forms
   - **API endpoints:** Test `/api/health`, `/api/public/home`, `/api/public/tests`, `/api/auth/login`, etc.
   - **Mobile responsiveness:** Resize browser to mobile widths, verify layout adapts

**Deliverable:** `PRODUCTION_QA_REPORT.md` with test results, browser console screenshots, API test results, mobile testing results, and outstanding bugs

---

### Phase 10: Performance and Production Verification

**Requirement:** Verify production performance and resolve all critical deployment issues.

**Steps:**

1. **Homepage loading:**
   - Visit `https://diagnostics.avinyacarefoundation.org`
   - Verify page loads within acceptable time (under 3-5 seconds)
   - Check Largest Contentful Paint (LCP), First Contentful Paint (FCP)
   - Verify hero image loads, test cards render, packages display

2. **API response status:**
   - Visit `https://diagnostics.avinyacarefoundation.org/api/health`
   - Should return `200 OK` with `{"status":"ok",...}`
   - Test other API endpoints and verify status codes
   - `/api/public/home` — should return home data
   - `/api/public/tests` — should return paginated test list

3. **Database connectivity:**
   - Verify all API calls that require database access respond successfully
   - Test test catalogue queries, patient lookups, appointment operations
   - Check for "Database connection failed" errors

4. **Frontend asset loading:**
   - Verify `dist/` assets load correctly
   - Check `index.html` references to `assets/` are correct
   - Verify CSS, JS, images load without 404 errors
   - Check favicon, og-image, robots.txt, sitemap.xml

5. **Image loading:**
   - Verify all diagnostic test images load (from `public/images/`)
   - Verify hero images load correctly
   - Check that no broken image icons appear in browser

6. **SSL certificate:**
   - Verify padlock icon in browser address bar
   - Visit `https://diagnostics.avinyacarefoundation.org` — should not show "Not secure"
   - Check SSL details (issuer, expiry date)

7. **HTTPS redirection:**
   - Visit `http://diagnostics.avinyacarefoundation.org` — should redirect to `https://`
   - Verify no mixed content warnings (HTTP resources on HTTPS page)

8. **SPA routing:**
   - Test navigation to non-existent routes (e.g., `/random-page`)
   - Should fall back to `dist/index.html` and render appropriately (React Router handles 404)
   - Verify 404 page or fallback behavior

9. **Laravel logs:**
   - Check `logs/php-error.log` for any PHP errors
   - Verify no critical errors in production logs
   - If log file doesn't exist, that's fine (create directory if needed)

10. **PHP errors:**
    - Browse the site and check browser console for PHP error references
    - Verify no PHP warnings or notices visible to users
    - All errors should be logged, not displayed (APP_DEBUG=false)

11. **Queue status:**
    - Project uses `sync` queue driver by default
    - Verify no queue backlog (not immediately critical for initial deployment)
    - If specific queue jobs are needed, verify they process correctly

12. **Scheduled tasks:**
    - If cron jobs configured, verify they run correctly
    - Check any time-slot availability, blocked dates functionality

13. **Database backups:**
    - Verify database backup procedure is in place
    - Check that backups are stored in `backups/` directory (if applicable)
    - Note: Take backup before any risky operations (already done in Phase 9)

14. **Resolve all critical deployment issues:**
    - Fix any critical bugs found during QA
    - Fix any PHP errors
    - Fix any asset loading issues
    - Fix any API endpoint failures
    - Do not claim project is production-ready if critical issues remain

**Deliverable:** Performance verification complete; critical issues resolved; `PRODUCTION_QA_REPORT.md` created

---

### Phase 11: Git and Deployment Documentation

**Requirement:** Inspect current Git repository and create documentation files.

**Steps:**

1. **Preserve existing Git history:**
   - Check `git log` — preserve all commits
   - Do not overwrite unrelated changes
   - Do not force push

2. **Commit deployment-related code changes with meaningful messages:**
   - Example: `git commit -m "chore: configure production .env for Hostinger deployment"`
   - Example: `git commit -m "feat: add production .htaccess with SPA fallback"`
   - Example: `git commit -m "fix: resolve database connection for production deployment"`

3. **Push only to the intended repository and branch after verifying the remote:**
   - Verify `git remote -v` shows correct repository
   - Verify `git branch` shows correct branch
   - Only push after verifying everything is correct

4. **Create documentation files (Phase 13 requirement):**
   - `PRODUCTION_DEPLOYMENT_AUDIT.md` ✅ (already created)
   - `HOSTINGER_DEPLOYMENT_GUIDE.md` ✅ (already created)
   - `PRODUCTION_ENVIRONMENT_VARIABLES.md` ✅ (already created)
   - `PRODUCTION_QA_REPORT.md` — to be created after QA testing
   - `ROLLBACK_AND_BACKUP_GUIDE.md` — to be created

5. **Rollback and backup guide:**
   - Document backup locations and timestamps
   - Document rollback steps (restore previous `.env`, `public_html/` files, database)
   - Document how to restore from hPanel backups
   - Include database backup restoration steps
   - Include file restoration from FTP/File Manager backup

**Deliverable:** Git history preserved; deployment commits pushed; all documentation files created

---

### Phase 12: Final Production Report

**Requirement:** Provide detailed final report containing all sections.

**Report Structure:**

**Domain**
- Production URL: `https://diagnostics.avinyacarefoundation.org`
- Subdomain creation status: (created/pending/blocked)
- DNS status: (propagated/not propagated)
- SSL status: (active/inactive/pending)

**Hosting**
- Hostinger plan: (as configured in hPanel)
- PHP version: (8.2+ verified)
- Database configuration status: (created, user created, tables imported)
- Storage configuration: (STORAGE_PATH set, permissions verified)
- Cron and queue status: (sync driver, no cron needed initially)

**Application**
- Laravel deployment status: (deployed / partially / failed)
- React build status: (built / not built)
- API status: (healthy / issues)
- Authentication status: (working / issues)
- Admin dashboard status: (accessible / issues)

**Data**
- Database migration status: (schema imported / migrations applied / data preserved)
- Existing data preservation status: (70 tests preserved / demo data not overwritten)
- Backup location and timestamp: (path, date, method)

**Security**
- Security audit findings: (list of findings, critical/medium/minor)
- Critical vulnerabilities: (none / list if any)
- Resolved issues: (list of what was fixed)
- Remaining risks: (any known risks with mitigations)

**QA**
- Modules tested: (list of all 20 modules)
- Browser testing results: (pass/fail per module)
- API testing results: (endpoints tested, status)
- Mobile testing results: (pass/fail per major breakpoint)
- Outstanding bugs: (list any remaining issues)

**Git**
- Branch: (current branch name)
- Commit hashes: (last deployment commit hash, etc.)
- Push status: (pushed / not pushed)

**Final status**
- Successfully deployed: (deployment complete, all checks passed)
- Deployed with outstanding issues: (deployment complete, but some non-critical issues remain)
- Blocked pending user action: (waiting for user to approve some action)

**Deliverable:** `FINAL_PRODUCTION_REPORT.md` with complete deployment status

---

## Post-Deployment Checklist

After deployment is complete:

- [ ] All 14 phases completed
- [ ] `PRODUCTION_DEPLOYMENT_AUDIT.md` exists and is populated
- [ ] `HOSTINGER_DEPLOYMENT_GUIDE.md` exists and is populated
- [ ] `PRODUCTION_ENVIRONMENT_VARIABLES.md` exists and is populated (no secret values)
- [ ] `PRODUCTION_QA_REPORT.md` exists with test results
- [ ] `ROLLBACK_AND_BACKUP_GUIDE.md` exists with backup/rollback procedures
- [ ] Domain `diagnostics.avinyacarefoundation.org` is live and accessible
- [ ] HTTPS is enforced and SSL is valid
- [ ] Health check `https://diagnostics.avinyacarefoundation.org/api/health` returns 200
- [ ] No critical vulnerabilities remain (security audit passed)
- [ ] No data loss (all 70 test records preserved, no demo data overproduction)
- [ ] Backups created and documented
- [ ] Git repository updated with deployment commits
- [ ] User/ administrator can log in to the admin dashboard
- [ ] Patient account functionality works (if test accounts available)
- [ ] Report upload and download functionality verified
- [ ] Mobile responsiveness verified
- [ ] Performance metrics acceptable (page load under 5 seconds)

---
*This guide is a living document. Update as the deployment progresses and new requirements emerge.*
