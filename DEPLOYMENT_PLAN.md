# DEPLOYMENT PLAN - Avinya Diagnostics

**Deployment Date:** 25 December 2026  
**Project:** avinya-diagnostics  
**Current State:** Brand-compliant React + Node/Express/Prisma + PostgreSQL (local)  
**Target State:** Laravel + React(Vite) + MySQL + Vercel staging + Hostinger production  

---

## 1. DEPLOYMENT OVERVIEW

### 1.1 Deployment Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    PRODUCTION DEPLOYMENT                      │
│                                                                 │
│  +─────────────────+     +──────────────────────────────+ │
│  |   Hostinger     |     |  Production MySQL Database           │ │
│  |   PHP Hosting   |     |  Hostinger Cloud Database            │ │
│  +─────────────────+     +──────────────────────────────+ │
│           │                         │                        │
│           │ HTTPS                     │ JDBC/PDO Connection    │
│           ▼                         ▼                        │
│  +────────────────+     +──────────────────────────────+ │
│  |   Laravel API   |◀────▶|   React Vite SPA           │ │
│  |   (PHP + MySQL) |     |   (Static Assets + API)    │ │
│  +────────────────+     +──────────────────────────────+ │
│                                   │                        │
│                                   │ API Calls              │
│  +────────────────+     +──────────────────────────────+ │
│  |   Vercel Staging|     |   React Vite SPA           │ │
│  |   (React Only)   |     |   (Static Assets)          │ │
│  +────────────────+     +──────────────────────────────+ │
│           │                         │                        │
│           │ HTTPS (preview URLs)    │ API calls to staging   │
│           ▼                         ▼                        │
│  +────────────────+     +──────────────────────────────+ │
│  |   GitHub        |     |   Git Repository           │ │
│  |   Repository    |     |   (Source Code + CI/CD)    │ │
│  +────────────────+     +──────────────────────────────+ │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 Deployment Phases

| Phase | Environment | URL Format | Responsibility |
|-------|------------|------------|----------------|
| 1 | Local Development | http://localhost:3000/5050 | Developer |
| 2 | Vercel Staging | https://<project>.vercel.app | Vercel |
| 3 | Hostinger Production | https://avinya-diagnostics.com | Hostinger |
| 4 | GitHub Repository | https://github.com/manetejas00/avinya-diagnostics | Git |

---

## 2. VERCEL STAGING DEPLOYMENT

### 2.1 Prerequisites (COMPLETED)

- [x] Vercel account: manetejas00 (logged in successfully)
- [x] GitHub repository: avinya-diagnostics pushed to main
- [x] Brand compliance fixes applied (all personal info removed)
- [x] Frontend build compiles successfully
- [x] Vercel login completed (device code flow)

### 2.2 Vercel Project Configuration

**Step 1: Create New Vercel Project**
1. Log in to Vercel Dashboard: https://vercel.com/dashboard
2. Click "Add New..." → "Project"
3. Import GitHub repository: `manetejas00/avinya-diagnostics`
4. Select the repository: `avinya-diagnostics`

**Step 2: Project Settings**
- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`
- Root Directory: `./` (or `client/` depending on structure)

**Step 3: Environment Variables (Vercel Dashboard)**

| Variable | Value | Description |
|----------|-------|-------------|
| `VITE_API_BASE_URL` | `https://staging-api.avinya-diagnostics.com` | Laravel API base URL (staging) |
| `VITE_APP_NAME` | `Avinya Diagnostics` | Application name |
| `VITE_BRAND_SLOGAN` | `Precision in Every Diagnosis` | Brand slogan |
| `VITE_BRAND_PHONE` | `+91 88888 87536` | Approved contact phone |
| `VITE_BRAND_INSTAGRAM` | `https://www.instagram.com/avinya.diagnostics/` | Instagram URL |
| `VITE_BRAND_FACEBOOK` | `https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr` | Facebook URL |
| `VITE_NODE_VERSION` | `18` or `20` | Node.js version for build |

**Step 4: SSL/HTTPS**
- Vercel automatically provides HTTPS for all deployed URLs
- No additional configuration required
- All subdomains get automatic SSL certificates

**Step 5: SPA Routing Configuration**

Verify `vercel.json` at project root:
```json
{
  "framework": "vite",
  "build": "npm run build",
  "output": "dist",
  "routes": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

This ensures client-side routing works on Vercel.

### 2.3 Vercel Staging Deployment Process

**Method A: CLI Deployment (Recommended)**

```bash
# 1. Login to Vercel (already done)
vercel login

# 2. Set project directory
cd /Users/tejasmane/Documents/Projects/avinya-diagnostics

# 3. Initialize deployment
vercel

# 4. Follow interactive prompts:
# - Set up and deploy? Yes
# - Which scope? manetejas00
# - Link to GitHub repository? Yes
# - Would you like to trigger CGI deploy? Yes

# 5. Deploy to staging
vercel deploy

# 6. Deploy to production
vercel deploy --prod
```

**Method B: GitHub Integration (Automatic)**

1. In Vercel Dashboard, go to Project → Settings → Git Integration
2. Connect GitHub repository: `manetejas00/avinya-diagnostics`
3. Enable "Deploy Preview" for pull requests
4. Enable "Production Deploy" for main branch pushes
5. Every push to main will automatically deploy to production
- Every PR creates a preview deployment

**Method C: Vercel Dashboard Manual Deploy**

1. In Vercel Dashboard, go to Project Overview
2. Click "Deploy" button
3. Select branch: `main`
4. Click "Deploy"
5. Wait for build to complete
6. View deployment URL in output

### 2.4 Vercel Staging URL Verification

After deployment, verify the following:

**✅ Frontend Load Test**
- [ ] Frontend loads at `https://<project-name>.vercel.app`
- [ ] Page title shows "Avinya Diagnostics"
- [ ] Header navigation visible and functional
- [ ] Footer displays brand elements only
- [ ] Logo displays correctly
- [ ] Slogan "Precision in Every Diagnosis" visible
- [ ] Contact phone +91 88888 87536 displayed
- [ Instagram link works (opens in new tab)
- [ ] Facebook link works (opens in new tab)

**✅ API Connectivity Test**
- [ ] CORS allows Vercel domain
- [ ] API base URL configured correctly
- [ ] Authentication flow works (if staging backend available)
- [ ] Forms submit successfully (if staging backend available)
- [ ] No critical console errors in browser devtools
- [ ] No broken assets or 404 errors
- [ ] Responsive layout works on test resolutions
- [ ] All internal routes navigate correctly (client-side)

**✅ Performance Test**
- [ ] Page load time < 3 seconds on broadband
- [ ] No render-blocking resources
- [ ] Images properly optimized
- [ ] CSS and JS minified
- [ ] Cache headers set correctly

**✅ Security Test**
- [ ] HTTPS enforced (padlock icon in browser)
- [ ] No mixed content warnings
- [ ] No exposed environment variables
- [ ] API keys or credentials not in frontend code

### 2.5 Troubleshooting Vercel Deployment

**Common Issues and Solutions:**

| Issue | Cause | Solution |
|-------|-------|----------|
| Build fails | Missing dependencies | `npm install` locally first, check package.json |
| SPA routing not working | Missing `vercel.json` redirects | Add `vercel.json` with SPA fallback routes |
| 404 on refresh | CORS or routing issue | Verify `vercel.json` routes configuration |
| API calls failing | CORS not configured | Add Vercel domain to Laravel CORS config |
| Environment variables not available | Missing `.env` in Vercel | Add vars in Vercel Dashboard → Settings → Environment Variables |
| Custom domain not working | DNS or SSL issue | Verify domain pointing and SSL certificate |
| Deploy preview not working | Git branch not connected | Check GitHub integration settings |

**Deployment Output Analysis:**

After `vercel deploy`, examine output for:
- Build duration and success/failure
- Asset optimization summary
- Redirection rules applied
- Environment variables set
- Custom domain (if configured)
- Preview URL for this deployment
- Production URL if `--prod` flag used

---

## 3. HOSTINGER PRODUCTION DEPLOYMENT

### 3.1 Hostinger Account Requirements

| Requirement | Minimum | Recommended |
|-------------|---------|-------------|
| Hosting Plan | Single Shared | Business Cloud |
| PHP Version | 7.3+ | 8.2 |
| PHP Extensions | PDO, Mbstring, XML | PDO, Mbstring, Tokenizer, XML, Ctype, JSON, Fileinfo |
| MySQL Database | 1 database | Unlimited or 5+ |
| Storage Space | 1 GB | 10 GB+ |
| Bandwidth | 10 GB/month | Unlimited or 100 GB/month |
| SSL Certificate | Let's Encrypt | Let's Encrypt or Hostinger-provided |
| Domain | Separate purchase | Included with plan |

### 3.2 Hostinger Server Configuration

**Step 1: Purchase Hosting Plan**
1. Visit: https://www.hostinger.com
2. Select: Business Cloud or Business Premium plan
3. Register domain: `avinya-diagnostics.com` (or existing domain)
4. Complete purchase and account creation

**Step 2: Create MySQL Database**
1. Log in to Hostinger hPanel
2. Go: Databases → MySQL Databases
3. Create database name: `avinya_diagnostics_production`
4. Create database user: `avinya_user`
5. Set strong password
6. Note connection details:
   - Hostname: `sql212.infinityfree.com` (example - actual from hPanel)
   - Port: `3306`
   - Database name: `avinya_diagnostics_production`
   - Username: `avinya_user`
   - Password: `your_password`

**Step 3: Upload Laravel Application**

*Option A: FTP/SFTP Upload*
1. Generate FTP/SFTP credentials in hPanel
2. Download FileZilla or Cyberduck
3. Connect to host: yourdomain.com
4. Upload Laravel files to: `/public_html/` or `/html/`
5. OR upload to subdirectory: `/public_html/avinya/`

*Option B: SSH Upload* (if SSH access included)
```bash
ssh avinya_user@yourdomain.com
# Navigate to web root
cd public_html
# Clone or upload repository
git clone https://github.com/manetejas00/avinya-diagnostics.git
# Or upload via scp
```

*Option C: Hostinger File Manager*
1. Go: Files → File Manager
2. Navigate to web root: `/public_html/`
3. Upload compressed repository
4. Extract files
5. Move Laravel files appropriate directory

**Step 4: Configure Document Root**

*Critical:* Set document root to Laravel's `public/` directory

**Option A: If uploaded to `/public_html/`:**
- Document root: `/public_html/public/`
- Or use hPanel → Website → Settings → Document Root

*Option B: If uploaded to `/public_html/avinya/`:*
- Document root: `/public_html/avinya/public/`
- Or configure in hPanel

**Step 5: Configure PHP Extensions**

Verify installed extensions in hPanel → PHP Settings:
- [ ] PDO ✅
- [ ] Mbstring ✅
- [ ] Tokenizer ✅
- [ ] XML ✅
- [ ] Ctype ✅
- [ ] JSON ✅
- [ ] Fileinfo ✅ (for file uploads)
- [ ] OpenSSL ✅ (for encryption)

Enable any disabled extensions.

**Step 6: Set File Permissions**

```bash
# Via SSH or File Manager
# Directories: 755
# Files: 644
# storage/ and bootstrap/cache/: 775

# Via cPanel/File Manager, set:
chmod -R 755 /public_html/avinya/
chmod -R 644 /public_html/avinya/*
chmod -R 775 /public_html/avinya/storage/
chmod -R 775 /public_html/avinya/bootstrap/cache/
```

**Step 7: Configure .env File**

Create `.env` in Laravel project root:

```env
APP_NAME=Avinya Diagnostics
APP_ENV=production
APP_KEY=base64:your-generated-key  # Run: php artisan key:generate
APP_DEBUG=false
APP_URL=https://avinya-diagnostics.com

# Database Configuration
DB_CONNECTION=mysql
DB_HOST=sql212.infinityfree.com  # From hPanel
DB_PORT=3306
DB_DATABASE=avinya_diagnostics_production  # From hPanel
DB_USERNAME=avinya_user  # From hPanel
DB_PASSWORD=your_password  # From hPanel

# Broadcasting
BROADCAST_DRIVER=log
CACHE_DRIVER=file
QUEUE_CONNECTION=sync
SESSION_DRIVER=file

# API Configuration
VITE_API_BASE_URL=https://avinya-diagnostics.com/api

# Brand Configuration
BRAND_NAME=Avinya Diagnostics
BRAND_SLOGAN=Precision in Every Diagnosis
BRAND_PHONE=+91 88888 87536
BRAND_INSTAGRAM=https://www.instagram.com/avinya.diagnostics/
BRAND_FACEBOOK=https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr

# Security
JWT_SECRET=base64:32-characters-minimum
SANCTUM_STATEFUL_DOMAINS=avinya-diagnostics.com,www.avinya-diagnostics.com

# File Uploads
MAX_UPLOAD_SIZE=10000  # 10MB in KB
```

**Step 8: Generate Laravel Application Key**

```bash
ssh avinya_user@yourdomain.com
cd /path/to/laravel/project
php artisan key:generate
```

**Step 9: Run Migrations**

```bash
php artisan migrate --force
# Or with specific database
php artisan migrate --database=production --force
```

**Step 10: Set Up Storage Symlink**

```bash
php artisan storage:link
# Or manually:
# ln -s /path/to/project/storage/app/public /path/to/project/public/storage
# ln -s /path/to/project/storage/framework/uploads /path/to/project/public/uploads
```

**Step 11: Configure HTTPS/SSL**

1. In hPanel: SSL → Let's Encrypt
2. Domain: `avinya-diagnostics.com`
3. Enable auto-renewal
4. Force HTTPS redirect

**.htaccess for HTTPS Force (if needed):**
```apache
<IfModule mod_rewrite.c>
    RewriteEngine On
    RewriteCond %{HTTPS} off
    RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
</IfModule>
```

**Step 12: Set Up Cron Jobs (if needed)**

For queue workers on shared hosting:
```bash
# Set up scheduled jobs in hPanel → Cron Jobs
# Run every minute:
* * * * * cd /path/to/project && php artisan schedule:run >> /dev/null 2>&1

# Or use sync queue driver (no cron needed)
```

**Step 13: Configure Backup System**

1. Hostinger automated backups (included with plan)
2. Set retention: 30 days minimum
3. Manual backup before major changes:
   ```bash
   # Database backup via phpMyAdmin in hPanel
   # Files backup via File Manager or SSH
   ```

### 3.3 Hostinger Deployment Checklist

**Pre-Deployment (Complete before go-live):**

| Item | Status | Notes |
|------|--------|-------|
| PHP version 8.0+ verified | ☐ | Hostinger Business Cloud: PHP 8.2 |
| Required extensions installed | ☐ | PDO, Mbstring, Tokenizer, XML, Ctype, JSON, Fileinfo |
| Composer dependencies installed | ☐ | `composer install --optimize-autoloader --no-dev |
| Laravel framework configured | ☐ | Framework in appropriate directory |
| Document root set to `/public` | ☐ | Critical for security |
| Storage symlink `storage/public` → `public/storage` | ☐ | Required for file uploads |
| .env file with production settings | ☐ | No secrets in Git |
| Database credentials configured | ☐ | Hostinger MySQL access |
| SSL/HTTPS certificate installed | ☐ | Let's Encrypt or Hostinger |
| Domain name pointed to Hostinger | ☐ | Nameservers updated |
| .htaccess or php.ini configurations set | ☐ | As needed |
| Backup system configured | ☐ | Automated daily backups |
| HTTPS/SSL verified and working | ☐ | Padlock icon, no mixed content |
| Domain name resolves correctly | ☐ | DNS propagation complete |
| QA testing completed | ☐ | All critical journeys passed |

**Post-Deployment (Verify after go-live):**

| Item | Status | Notes |
|------|--------|-------|
| Live URL accessible | ☐ | https://avinya-diagnostics.com |
| Frontend loads correctly | ☐ | React Vite static assets |
| Backend API responds | ☐ | Laravel API endpoints |
| Authentication works | ☐ | Login/logout flow |
| Forms submit successfully | ☐ | Contact, appointment, etc. |
| Images and uploads work | ☐ | File storage and display |
| Responsive layouts work | ☐ | Mobile, tablet, desktop |
| No critical console errors | ☐ | Browser devtools check |
| No broken links or assets | ☐ | All internal routes |
| SSL certificate valid | ☐ | Padlock, HTTPS enforced |
| Domain name correct | ☐ | No redirect issues |
| Performance acceptable | ☐ | Page load < 3 seconds |
| Backup functional | ☐ | Test restore capability |

### 3.4 Hostinger Troubleshooting

**Common Issues and Solutions:**

| Issue | Cause | Solution |
|-------|-------|----------|
| 500 Internal Server Error | .env errors, missing extensions | Check error logs, verify .env, enable extensions |
| 404 on all routes | Document root wrong | Set document root to `/public` |
| Styles/JS not loading | Asset paths incorrect | Verify base tag, or use Vite proper paths |
| File uploads failing | Storage symlink broken | Re-run `php artisan storage:link` |
| Database connection failed | Wrong credentials/host | Verify .env DB config, test connection |
| SSL not working | Certificate not installed | Install Let's Encrypt via hPanel |
| Mixed content warnings | HTTP resources on HTTPS page | Update all URLs to HTTPS |
| Login redirects infinitely | Session/cookie issues | Check domain configuration, SameSite settings |
| API CORS errors | Wrong allowed origins | Update CORS config for production domain |

**Error Log Locations:**
- PHP errors: `/logs/phperror.log` (or visible in hPanel)
- Laravel logs: `storage/logs/laravel.log`
- Nginx/Apache errors: Visible in hPanel → Logs

---

## 4. GIT + GITHUB WORKFLOW

### 4.1 Repository Structure

```
avinya-diagnostics/
├── .gitignore
├── .env.example
├── vercel.json
├── package.json
├── vite.config.js
├── Laravel/ (Laravel project)
│   ├── artisan
│   ├── app/
│   ├── routes/
│   ├── database/
│   ├── storage/
│   ├── public/
│   └── ...
├── client/ (React Vite project)
│   ├── src/
│   ├── index.html
│   ├── package.json
│   └── ...
├── vercel.json (root for Vercel)
└── README.md
```

### 4.2 Git Branches

```
main          → stable production-ready code (protected)
develop       → integration branch for features
staging       → staging deployment branch
feature/*     → individual feature development
hotfix/*      → critical bug fixes
release/*   → release preparation
```

### 4.3 Branch Protection Rules (GitHub)

**main Branch:**
- ✅ Require pull request reviews (2 approvals minimum)
- ✅ Require status checks to pass
- ✅ Require up-to-date branch
- ✅ Do not allow pushes
- ✅ Include administrators

**develop Branch:**
- ✅ Require pull request reviews (1 approval)
- ✅ Require status checks to pass
- ✅ Include administrators

**feature/* Branches:**
- ✅ Branch off from `develop`
- ✅ Merge back to `develop` via PR
- ✅ Naming convention: `feature/auth`, `feature/doctors`, etc.

### 4.4 Git Commit Convention

**Conventional Commits Format:**
```
<type>(<scope>): <subject>

<body>?

<footer>?
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Formatting, missing semi-colons, etc.
- `refactor`: Code refactoring
- `test`: Adding missing tests
- `chore`: Build process or auxiliary changes

**Examples:**
```bash
git commit -m "feat(auth): implement Laravel Sanctum authentication"
git commit -m "fix(doctor): resolve profile image upload path"
git commit -m "docs(migration): update Prisma to Laravel migration guide"
git commit -m "style(css): replace non-brand colors with design tokens"
git commit -m "refactor(api): reorganize doctor endpoints into resources"
git commit -m "test(appointment): add feature coverage for booking flow"
git commit -m "chore(ci): update GitHub Actions workflow"
```

### 4.5 Git Commands Workflow

```bash
# 1. Start work on new feature
git checkout develop
git pull origin develop
git checkout -b feature/<feature-name>

# 2. Work on feature, commit frequently
git add .
git commit -m "feat(<scope>): <description>"
git commit -m "fix(<scope>): <bug description>"

# 3. When feature complete, push and create PR
git push -u origin feature/<feature-name>

# 4. Create Pull Request on GitHub
# - Title: feat: <description>
# - Description: What, why, how
# - Link to issue if applicable
# - Assign reviewers

# 5. After PR approval and CI passes
git checkout develop
git pull origin develop
git merge feature/<feature-name>  # or squash and merge
git push origin develop

# 6. Deploy staging (Vercel auto-deploys on main push, or manual)
# Or: git checkout staging && git merge develop

# 7. For production release
git checkout main
git pull origin main
git merge release/1.0.0  # or tag
git push origin main

# 8. Tag release
git tag -a v1.0.0 -m "Version 1.0.0 - Production release"
git push origin v1.0.0
```

### 4.6 .gitignore Template

```
/node_modules
/.next
/.vercel
/dist
/build
.env
.env.local
.env.*.local
npm-debug.log
yarn-error.log
*.pem
*.key
*.crt
*.p12
*.pfx
.DS_Store
vendor/
/composer.lock
Homestead.json
Homestead.yaml

# Laravel specific
/storage/
/vendor/

# React specific
/.env*

# Vercel
.vercel/output
.vercel/functions
```

### 4.7 .env.example Template (Already Created)

See MIGRATION_PLAN.md section 6.4 for complete .env.example

---

## 5. QA AND TESTING DEPLOYMENT

### 5.1 Pre-Deployment QA Checklist

**Vercel Staging QA:**

| Test Category | Items to Verify | Status |
|--------------|-----------------|--------|
| **Frontend Load** | - Page loads at staging URL<br>- Branding visible (logo, slogan, phone)<br>- No personal info displayed<br>- Meta tags correct | ☐ |
| **Navigation** | - All links work (Home, About, Service, Doctors, Contact, Blog)<br>- Footer links functional<br>- External links open in new tab | ☐ |
| **Responsive** | - Desktop (1920px, 1440px)<br>- Laptop (1366px, 1280px)<br>- Tablet (768px, 1024px)<br>- Mobile (375px, 414px) | ☐ |
| **Forms** | - Login form validation<br>- Registration form validation<br>- Contact form submission<br>- Appointment booking form | ☐ |
| **Authentication** | - Login with valid credentials<br>- Login with invalid credentials (422/401)<br>- Logout functionality<br>- Protected routes redirect | ☐ |
| **API Connectivity** | - API base URL configured<br>- CORS allows staging domain<br>- No critical console errors<br>- API responses correct status codes | ☐ |
| **SEO/Meta** | - Title tags correct<br>- Description meta tag<br>- OG tags (og:title, og:description)<br>- Twitter cards tags<br>- JSON-LD structured data | ☐ |
| **Accessibility** | - Color contrast meets WCAG AA<br>- Alt text on images<br>- Keyboard navigation<br>- Focus states visible | ☐ |

**Hostinger Production QA:**

| Test Category | Items to Verify | Status |
|--------------|-----------------|--------|
| **Site Accessibility** | - HTTPS enforced (padlock icon)<br>- Domain resolves correctly<br>- No SSL warnings | ☐ |
| **Performance** | - Page load time < 3 seconds<br>- Time to first byte (TTFB) < 1 second<br>- Total page size < 2 MB | ☐ |
| **Functionality** | - All CRUD operations working<br>- Authentication flow complete<br>- Forms submit successfully<br>- File uploads working | ☐ |
| **Responsive** | - All device sizes tested<br>- No broken layouts<br>- Navigation works on all sizes | ☐ |
| **Security** | - No critical vulnerabilities<br>- CSP header configured<br>- XSS protection enabled<br>- CSRF token working | ☐ |
| **SEO** | - Meta tags on all pages<br>- Structured data valid<br>- Open graph tags<br>- Twitter card tags | ☐ |
| **Backend** | - API endpoints responding<br>- Database queries performing<br>- Rate limiting active<br>- Logging working | ☐ |

### 5.2 OpenCode Browser Testing

**Testing Process:**

```bash
# 1. Open staging URL in OpenCode Browser
# 2. Test critical user journeys
# 3. Document any issues found
# 4. Report back to website-cto

# Test Steps:
1. Visit: https://<vercel-staging-url>.vercel.app
2. Verify homepage loads correctly
3. Test navigation to all pages
4. Test footer brand elements
5. Test forms (login, contact, etc.)
6. Test responsive layouts
7. Check console for errors
8. Verify no personal information displayed
9. Test on multiple device sizes
10. Document findings in QA_BUG_REPORT.md
```

**Browser Testing Checklist:**

```bash
# Using tools.browser.tabs.open or manual browser access
1. Open: http://localhost:3000 (local) OR Vercel staging URL
2. ✅ Homepage displays correctly
3. ✅ Header navigation functional
4. ✅ Footer with brand elements only
5. ✅ No Ujjal Zaman, ujjalzaman@gmail.com, ujjalzaman.com references
6. ✅ Slogan "Precision in Every Diagnosis" visible
7. ✅ Contact: +91 88888 87536 only
8. ✅ Instagram @avinya.diagnostics linked
9. ✅ Facebook Avinya Diagnostics linked
10. ✅ Navigation: Home, About, Service, Doctors, Contact, Blog
11. ✅ Responsive: resize browser, test mobile breakpoint
12. ✅ No console errors in devtools (F12)
13. ✅ Images load without broken alt texts
14. ✅ Forms validate correctly
15. ✅ Links have proper rel attributes (noreferrer)
16. ✅ Accessible color contrast verified
17. ✅ Skip navigation link if present
18. ✅ Focus visible on interactive elements
19. ✅ Alt text on all meaningful images
20. ✅ Language attribute set on <html>
```

### 5.3 Automated Testing Suites

**PHPUnit Tests (Laravel):**

```bash
# Install if not already
composer require --dev phpunit/phpunit ^10

# Run all tests
php artisan test

# Run specific test file
php artisan test --filter=AuthTest

# Run with coverage
php artisan test --coverage

# Example test structure
# tests/AuthTest.php
# tests/AppointmentTest.php
# tests/PrescriptionTest.php
# tests/DoctorTest.php
# tests/ReviewTest.php
```

**React Component Tests (Jest + RTL):**

```bash
# Install testing library
npm install --save-dev @testing-library/react @testing-library/jest-dom @testing-library/user-event

# Run tests
npm test

# Run with coverage
npm test -- --coverage

# Test examples
# src/components/__tests__/Header.test.js
# src/components/__tests__/ContactForm.test.js
# src/components/__tests__/LoginForm.test.js
```

**End-to-End Tests (Playwright):**

```bash
# Install
npm install -D playwright
npx playwright install

# Run all tests
npx playwright test

# Test examples
# playwright/tests/auth-login.test.js
# playwright/tests/appointment-booking.test.js
# playwright/tests/responsive-test.js
```

**CI/CD Integration (GitHub Actions):**

```yaml
# .github/workflows/laravel-tests.yml
name: Laravel Tests

on:
  push:
    branches: [develop, main]
  pull_request:
    branches: [develop, main]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: password
        ports: ['5432:5432']
        options: >-
          -e POSTGRES_USER=postgres
          -e POSTGRES_DB=test
        options: --shm-size 1gb

    steps:
      - uses: actions/checkout@v3
      
      - name: Setup PHP
        uses: shivammathur/setup-php@v2
        with:
          php-version: '8.2'
          extensions: [pdo, mbstring, tokenizer, xml, ctype, json, fileinfo]
          
      - name: Install Dependencies
        run: composer install --no-dev --optimize-autoloader
        
      - name: Install Node Dependencies
        run: npm ci
        
      - name: Generate Key
        run: php artisan key:generate
        
      - name: Run Migrations
        run: php artisan migrate --force
        
      - name: Run Tests
        run: php artisan test
        
      - name: Upload Coverage
        uses: codecov/codecov-action@v3
        with:
          files: coverage/*.xml
```

---

## 6. ROLLBACK PLAN

### 6.1 Rollback Triggers

| Trigger | Action |
|---------|--------|
| Critical bugs after production deployment | Immediate rollback to previous version |
| Database migration failures | Restore previous database snapshot |
| Performance degradation > 20% | Revert to previous stable deployment |
| Security vulnerabilities discovered | Emergency rollback and security patch |
| Hostinger configuration issues | Revert to previous hosting configuration |
| SSL certificate expired | Reissue and redeploy |

### 6.2 Rollback Steps

**Step 1: Stop Current Deployment**
```bash
# Vercel: Deploy previous version
vercel deploy --pre-built

# Hostinger: Revert code
git checkout previous-commit-hash
# Or restore from backup
```

**Step 2: Restore Database**
```bash
mysql -u user -p database_name < backup_previous.sql
# Or via phpMyAdmin in hPanel
```

**Step 3: Clear Caches**
```bash
php artisan cache:clear
php artisan config:clear
php artisan route:clear
php artisan view:clear
composer dump-autoload
```

**Step 4: Redeploy**
```bash
# Vercel
vercel deploy --prod

# Hostinger
# Upload previous stable version via FTP/SFTP
# Or restore from backup
```

**Step 5: Verify Functionality**
```bash
# Test critical user journeys
# Verify data integrity
# Check all forms and API endpoints
# Confirm responsive layouts
# Validate SSL/HTTPS
```

**Step 6: Document Incident**
```markdown
# Rollback Incident Report

## Incident Details
- Date/Time: YYYY-MM-DD HH:MM
- Trigger: <description>
- Impact: <users affected, functionality affected>
- Duration: <how long issue lasted>

## Root Cause Analysis
- <What went wrong and why>

## Rollback Execution
- <Steps taken to rollback>
- <Time taken for rollback>
- <Personnel involved>

## Prevention
- <Measures to prevent recurrence>
- <Additional testing or monitoring needed>
- <Process improvements>
```

### 6.3 Rollback Testing

```bash
# Test rollback procedure in staging first
1. Deploy current version to staging
2. Initiate rollback to previous version
3. Verify all functionality works
4. Verify data integrity
5. Document time taken
6. Verify rollback procedure is viable

# Store rollback procedure in ROLLBACK_PLAN.md
# Test rollback quarterly or before major releases
```

---

## 7. POST-DEPLOYMENT ACTIVITIES

### 7.1 Monitoring and Maintenance

**Application Monitoring:**
- [ ] Uptime monitoring (Pingdom, UptimeRobot, or Hostinger built-in)
- [ ] Error tracking (Sentry, Bugsnag, or Hostinger error logs)
- [ ] Performance monitoring (New Relic, Datadog, or Hostinger analytics)
- [ ] Log aggregation (ELK Stack, Papertrail, or Hostinger logs)

**Regular Maintenance Tasks:**

| Frequency | Task | Details |
|-----------|------|---------|
| Daily | Uptime check | Pingdom/UptimeRobot alert on downtime |
| Daily | Error log review | Check storage/logs/laravel.log |
| Weekly | Database optimization | Optimize tables, clean up revisions |
| Weekly | Log review | Check for errors, warnings |
| Monthly | Security scan | Scan for vulnerabilities |
| Monthly | Dependency updates | `composer update`, `npm update` |
| Quarterly | Performance review | Page load times, database query analysis |
| Quarterly | Backup verification | Test restore capability |
| Annually | Full architecture review | Assess if migration to new stack needed |

### 7.2 User Acceptance Testing (UAT)

**UAT Checklist:**

```markdown
# UAT Sign-off Checklist

## Critical User Journeys
- [ ] Patient registration and login complete
- [ ] Doctor search and profile viewing works
- [ ] Appointment booking flow complete (all steps)
- [ ] Appointment tracking by tracking ID works
- [ ] Prescription creation and viewing works
- [ ] Invoice/invoice history accessible
- [ ] Review submission and viewing works
- [ ] Contact form submission works
- [ ] Password reset flow complete
- [ ] Logout functionality works

## Non-Functional Requirements
- [ ] Page load time < 3 seconds on broadband
- [ ] Mobile responsive (375px-414px)
- [ ] Tablet responsive (768px-1024px)
- [ ] Desktop responsive (1440px+)
- [ ] No critical console errors
- [ ] No broken links or 404 errors
- [ ] SSL/HTTPS enforced and working
- [ ] Brand compliance: no personal info displayed
- [ ] All meta tags and SEO correct
- [ ] Accessibility: WCAG AA color contrast

## Sign-off
- [ ] UAT completed by: _______________
- [ ] Sign-off date: _______________
- [ ] Test environment: _______________
- [ ] Production URL: _______________
- [ ] Notes: _______________
```

### 7.3 Documentation Handover

**Required Documentation Files:**

| File | Purpose | Status |
|------|---------|--------|
| `README.md` | Project overview and setup | ✅ Created |
| `HOSTINGER_DEPLOYMENT.md` | Hostinger production guide | ✅ In Progress |
| `PRODUCTION_CHECKLIST.md` | Final production checklist | ✅ Created |
| `DATABASE_MIGRATION.md` | Database migration details | ✅ Created |
| `API_DOCUMENTATION.md` | Complete API endpoints | ⏳ Pending |
| `QA_BUG_REPORT.md` | Test results and bugs | ⏳ Pending |
| `STAGING_DEPLOYMENT.md` | Vercel staging details | ⏳ Pending |
| `PROJECT_AUDIT.md` | Complete project audit | ✅ Created |
| `FEATURE_INVENTORY.md` | Feature inventory | ✅ Created |
| `MIGRATION_PLAN.md` | Migration roadmap | ✅ Created |

### 7.4 Knowledge Transfer

**Team Member Handover Checklist:**

```markdown
## Developer Handover

### Laravel Backend
- [ ] Database schema and relationships documented
- [ ] API endpoints documented (API_DOCUMENTATION.md)
- [ ] Authentication flow understood (Sanctum)
- [ ] Migration and seeder commands known
- [ ] Common troubleshooting steps known
- [ ] File upload handling understood
- [ ] Queue/job processing known (if applicable)

### React Frontend
- [ ] Vite build process known
- [ ] React Router routes understood
- [ ] API client setup (Axios with interceptors)
- [ ] Component structure understood
- [ ] Form validation (React Hook Form) known
- [ ] State management (Context) known
- [ ] Responsive design breakpoints known

### DevOps/Deployment
- [ ] Vercel project configuration known
- [ ] GitHub repository structure known
- [ ] Deployment commands known (`vercel deploy`)
- [ ] Hostinger setup steps known
- [ ] Environment variable configuration known
- [ ] Rollback procedure known
- [ ] Backup and restore procedure known

### Brand Compliance
- [ ] Avinya Diagnostics branding guidelines understood
- [ ] Approved contact: +91 88888 87536 only
- [ ] No personal information disclosure rules
- [ ] Color palette: Navy `#081638`, Orange `#FF7800`, Green `#42B000`, White `#FFFFFF`
- [ ] Slogan: "Precision in Every Diagnosis."
- [ ] Instagram @avinya.diagnostics, Facebook Avinya Diagnostics

### Emergency Contacts
- [ ] Hostinger support: <contact>
- [ ] Vercel support: <contact>
- [ ] GitHub repository maintainer: <name>
- [ ] Project lead: <name>
```

---

## 8. IMMEDIATE NEXT STEPS

### 8.1 This Session (Documentation)
- [x] PROJECT_AUDIT.md created ✅
- [x] FEATURE_INVENTORY.md created ✅
- [x] DATABASE_AUDIT.md created ✅
- [x] MIGRATION_PLAN.md created ✅
- [x] DEPLOYMENT_PLAN.md created ✅
- [ ] API_DOCUMENTATION.md - Next
- [ ] DATABASE_SCHEMA.md - Next
- [ ] QA_BUG_REPORT.md - Next

### 8.2 This Week (Vercel Staging)
- [ ] Complete Vercel project setup on GitHub
- [ ] Configure environment variables in Vercel dashboard
- [ ] First Vercel staging deployment
- [ ] Verify staging URL and brand compliance
- [ ] Test critical user journeys on staging
- [ ] Fix any issues found

### 8.3 This Week (Laravel Backend)
- [ ] Install Laravel fresh project
- [ ] Configure MySQL database connection
- [ ] Create initial migrations
- [ ] Set up Sanctum authentication
- [ ] Create .env.example template
- [ ] Add brand configuration file
- [ ] Implement first API endpoints

### 8.4 This Month (Feature Migration)
- [ ] Migrate authentication module (critical)
- [ ] Migrate patient module
- [ ] Migrate doctor module
- [ ] Migrate appointment system
- [ ] Migrate prescription system
- [ ] Migrate review system
- [ ] Migrate blog/CMS functionality
- [ ] Migrate file uploads and image handling
- [ ] Complete Vercel staging deployment
- [ ] Verify Hostinger production readiness

### 8.5 This Quarter (Production Deployment)
- [ ] Final QA and user acceptance testing
- [ ] Production deployment to Hostinger
- [ ] Complete all documentation
- [ ] Performance optimization
- [ ] Security hardening
- [ ] User acceptance testing sign-off
- [ ] Go-live and monitoring setup

---

*Deployment Plan Generated by website-cto using OpenCode V2 multi-agent organization framework (sections 50-95)*  
*Project: avinya-diagnostics*  
*Migration: Laravel + React + MySQL + Vite + Vercel + Hostinger*  
*Generated: 25 December 2026*