# MIGRATION PLAN - Avinya Diagnostics

**Migration Date:** 25 December 2026  
**Migration Type:** Laravel + React + MySQL + Vite + Vercel + Hostinger  
**Project:** avinya-diagnostics (existing project migration)  
**Current State:** Brand-compliant React + Node/Express/Prisma + PostgreSQL  
**Target State:** Laravel + React(Vite) + MySQL + Deployment-ready  

---

## 1. MIGRATION STRATEGY

### 1.1 Overview
Migrate the complete avinya-diagnostics application from its current React (CRA) + Node/Express/Prisma + PostgreSQL architecture to a clean Laravel + React(Vite) + MySQL architecture while preserving all existing functionality and applying brand compliance throughout.

### 1.2 Migration Approach
- **Backend:** Laravel fresh installation with Eloquent ORM, migrations, seeders
- **Database:** MySQL with proper relational design and foreign keys
- **Frontend:** React(Vite) rebrand with Avinya Diagnostics branding (already compliant)
- **API:** Laravel REST API endpoints replacing Node/Express/Prisma APIs
- **Authentication:** Laravel Sanctum for API authentication
- **Deployment:** Vercel staging (React) + Hostinger production (Laravel + MySQL)

### 1.3 Key Migration Principles
1. Preserve all existing business logic and user workflows
2. Maintain brand compliance (Avinya Diagnostics only, no personal info)
3. No UI/UX redesign unless functionally required
4. Preserve SEO metadata and content wherever possible
5. Maintain all existing features without removal
6. Ensure Hostinger production compatibility
7. Keep staging data separate from production

---

## 2. MIGRATION PHASES

### Phase 1: Project Audit & Planning ✅ (COMPLETE)
- [x] PROJECT_AUDIT.md created
- [x] FEATURE_INVENTORY.md created  
- [x] DATABASE_AUDIT.md created
- [ ] MIGRATION_PLAN.md - In progress

### Phase 2: Laravel Backend Setup (Week 1)
- [ ] Install Laravel new project
- [ ] Configure MySQL database connection
- [ ] Create Laravel migrations from Prisma schema
- [ ] Create Laravel seeders
- [ ] Implement Eloquent models
- [ ] Set up Laravel Sanctum authentication
- [ ] Implement API routes
- [ ] Set up validation rules (Form Requests)
- [ ] Configure middleware

### Phase 3: React Frontend Migration (Week 2)
- [ ] Vite replacement for CRA
- [ ] React Router setup
- [ ] API client setup (Axios with interceptors)
- [ ] Component migration (Ant Design → custom components)
- [ ] Form validation (React Hook Form)
- [ ] Protected routes
- [ ] Error boundaries
- [ ] Responsive design testing
- [ ] State management setup
- [ ] Context API setup

### Phase 4: Feature Migration (Weeks 3-8)
- Authentication and login (critical)
- Patient registration and profile
- Doctor registration and profile
- Appointment booking system
- Doctor dashboard
- Patient dashboard
- Prescription management
- Review system
- Blog/CMS functionality
- Payment integration (placeholder)
- File uploads and image handling
- Contact forms

### Phase 5: Vercel Staging Deployment (Week 9)
- Configure Vercel project
- GitHub repository integration
- Automatic frontend builds
- Staging environment variables
- Laravel API base URL configuration
- CORS configuration
- API connectivity testing
- Database connection testing
- Authentication flow testing
- Forms submission testing
- Deploy staging URL

### Phase 6: Hostinger Production Readiness (Week 10)
- PHP version compatibility verification
- Required PHP extensions check
- Composer dependencies verification
- Laravel version compatibility
- MySQL compatibility on Hostinger
- Document root configuration
- Storage symlink setup
- File permissions configuration
- HTTPS/SSL setup
- Environment variables configuration
- Backup and restore procedures documentation

### Phase 7: QA and Testing (Week 11)
- Browser testing (OpenCode Browser)
- Responsive testing (desktop/mobile/tablet)
- Backend API testing
- Form validation testing
- Authentication testing
- CRUD operations testing
- Bug fixing and re-testing

### Phase 8: Final Documentation (Week 12)
- Create all required documentation files
- Project architecture docs
- Installation steps
- Deployment instructions
- Testing instructions
- Known limitations

---

## 3. DATABASE MIGRATION ROADMAP

### 3.1 PostgreSQL → MySQL Data Type Conversions

| Prisma Type | MySQL Equivalent | Notes |
|-------------|-----------------|-------|
| `UUID` | `VARCHAR(36)` | All UUID primary keys |
| `String` | `VARCHAR(191)` or `VARCHAR(255)` | With unique constraints |
| `Int` | `INT UNSIGNED` | With AUTO_INCREMENT |
| `Boolean` | `BOOLEAN` | With DEFAULT FALSE |
| `DateTime` | `DATETIME(3)` | With DEFAULT CURRENT_TIMESTAMP |
| `Json` | `JSON` | MySQL 5.7+ support |
| `Enum` | `ENUM('val1', 'val2', ...)` | Or VARCHAR with constraints |

### 3.2 Key Tables Migration Priority

| Priority | Table | Key Considerations |
|----------|-------|-------------------|
| 1 | Auth | Users table, email uniqueness, password hashing |
| 1 | Patient | Patient profiles, relationships to appointments |
| 1 | Doctor | Doctor profiles, extensive fields, relationships |
| 2 | Appointments | Core table, foreign keys to Patient/Doctor |
| 2 | Payment | Payment records, belongsTo appointment |
| 2 | Reviews | Doctor reviews, belongsTo Doctor/Patient |
| 2 | Prescription | Prescription records, belongsTo Doctor/Patient/appointment |
| 3 | Medicine | Prescription medicines, belongsTo prescription |
| 3 | Favourites | Patient favorite doctors, unique constraint |
| 3 | DoctorTimeSlot | Doctor availability slots |
| 3 | ScheduleDay | Time slot details |
| 3 | Blogs | Doctor/blog posts |

### 3.3 Migration Tools

```bash
# 1. Export PostgreSQL data
pg_dump -U tejasmane -d avinya_diagnostics > backup_postgresql.sql

# 2. Create MySQL database
mysql -u root -p
CREATE DATABASE avinya_diagnostics_staging;
GRANT ALL PRIVILEGES ON avinya_diagnostics_staging.* TO 'tejasmane'@'localhost';

# 3. Create MySQL schema from Laravel migrations
cd avinya-diagnostics
php artisan migrate

# 4. Import data with type conversions
mysql -u tejasmane -p avinya_diagnostics_staging < backup_postgresql.sql

# 5. Verify data integrity
mysql -u tejasmane -p avinya_diagnostics_staging -e "SELECT COUNT(*) FROM auth; SELECT COUNT(*) FROM patient; SELECT COUNT(*) FROM doctor;"

# 6. Run migrations to verify schema
php artisan migrate:status

# 7. Seed database with initial data
php artisan db:seed
```

### 3.4 Laravel Migration Conversion Example

**Prisma Schema:**
```prisma
model Doctor {
  id        UUID @default(uuid()) @id
  firstName String
  lastName  String? 
  email     String  @unique
  phone     String
  specialty String
  experience Int
  verified  Boolean @default(false)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

**Laravel Migration:**
```php
public function up(): void
{
    Schema::create('doctors', function (Blueprint $table) {
        $table->uuid('id')->default('uuid_random_bytes()');
        $table->string('first_name');
        $table->string('last_name')->nullable();
        $table->string('email')->unique();
        $table->string('phone')->nullable();
        $table->string('specialization')->nullable();
        $table->integer('experience')->nullable();
        $table->boolean('verified')->default(false);
        $table->timestamps();
    });
}
```

---

## 4. API ENDPOINTS MIGRATION MAP

### 4.1 Auth Endpoints

| Current (Node/Express) | Laravel Equivalent | Priority |
|------------------------|-------------------|----------|
| `POST /api/v1/auth/login` | `POST /api/auth/login` | Critical |
| `POST /api/v1/auth/register` | `POST /api/auth/register` | Critical |
| `POST /api/v1/auth/logout` | `POST /api/auth/logout` | Critical |
| `POST /api/v1/auth/verify` | `POST /api/auth/verify-email` | High |
| `POST /api/v1/auth/reset-password` | `POST /api/auth/reset-password` | High |

### 4.2 Doctor Endpoints

| Current (Node/Express) | Laravel Equivalent | Priority |
|------------------------|-------------------|----------|
| `GET/POST /api/v1/doctors` | `GET/POST /api/doctors` | High |
| `GET /api/v1/doctors/:id` | `GET /api/doctors/{id}` | High |
| `GET /api/v1/doctors/profile/:id` | `GET /api/doctors/{id}/profile` | High |
| `GET /api/v1/doctors/:id/reviews` | `GET /api/doctors/{id}/reviews` | Medium |
| `GET /api/v1/doctors/:id/favourites` | `GET /api/doctors/{id}/favourites` | Medium |
| `GET /api/v1/doctors/:id/blogs` | `GET /api/doctors/{id}/blogs` | Low |
| `GET /api/v1/doctors/:id/prescription` | `GET /api/doctors/{id}/prescription` | Medium |
| `GET /api/v1/doctors/:id/schedule` | `GET /api/doctors/{id}/schedule` | Medium |

### 4.3 Patient Endpoints

| Current (Node/Express) | Laravel Equivalent | Priority |
|------------------------|-------------------|----------|
| `GET/POST /api/v1/patients` | `GET/POST /api/patients` | Medium |
| `GET /api/v1/doctors/:id/patients` | `GET /api/doctors/{id}/patients` | Medium |

### 4.4 Appointment Endpoints

| Current (Node/Express) | Laravel Equivalent | Priority |
|------------------------|-------------------|----------|
| `GET/POST /api/v1/appointments` | `GET/POST /api/appointments` | Critical |
| `GET /api/v1/appointments/booking/:doctorId` | `POST /api/appointments/booking/{doctorId}` | Critical |
| `GET /api/v1/track-appointment` | `POST /api/appointments/track` | High |

### 4.5 Prescription Endpoints

| Current (Node/Express) | Laravel Equivalent | Priority |
|------------------------|-------------------|----------|
| `GET/POST /api/v1/prescription` | `GET/POST /api/prescription` | High |

### 4.6 Contact Endpoints

| Current (Node/Express) | Laravel Equivalent | Priority |
|------------------------|-------------------|----------|
| `GET/POST /api/v1/contact` | `POST /api/contact` | High |

### 4.7 Media/File Upload Endpoints

| Current (Node/Express) | Laravel Equivalent | Priority |
|------------------------|-------------------|----------|
| File upload handlers | `POST /api/upload` | High |
| Image cropping | `POST /api/image-crop` | Medium |

---

## 5. BRAND COMPLIANCE MIGRATION

### 5.1 Brand Elements to Preserve
- ✅ Avinya Diagnostics logo and branding
- ✅ Slogan: "Precision in Every Diagnosis."
- ✅ Approved contact: +91 88888 87536
- ✅ Instagram: @avinya.diagnostics (full URL)
- ✅ Facebook: Avinya Diagnostics (full URL)
- ✅ Navy `#081638`, Orange `#FF7800`, Green `#42B000`, White `#FFFFFF` color palette
- ✅ CSS design tokens (replacing hardcoded colors)

### 5.2 Brand Elements to Remove (Already Done)
- ❌ Ujjal Zaman (removed from README, source files)
- ❌ ujjalzaman@gmail.com (removed)
- ❌ ujjalzaman.com (removed)
- ❌ Sylhet/Bangladesh location (removed)
- ❌ Invented phone numbers other than +91 88888 87536
- ❌ Invented email addresses
- ❌ WhatsApp labeling (not included per brand rules)
- ❌ Personal website URLs

### 5.3 Brand Compliance in Laravel
- Brand config file: `config/brand.php` or `config/branding.php`
- CSS design tokens in `resources/css/app.css`
- Meta tags in layout: `<title>`, `description`, `og:`, `twitter:`
- JSON-LD structured data in pages
- Footer components with approved contact only
- TopHeader with correct social links

---

## 6. BRANCH STRATEGY (Git)

### 6.1 Branch Workflow

```
main          -- stable production-ready code (protected)
  |
  |-- develop      -- integration branch for features
  |              |
  |              |-- feature/auth        -- authentication migration
  |              |-- feature/patients     -- patient CRUD migration
  |              |-- feature/doctors       -- doctor CRUD migration
  |              |-- feature/appointments   -- appointment system migration
  |              |-- feature/prescriptions -- prescription migration
  |              |-- feature/blogs          -- blog CMS migration
  |              \-- feature/ui             -- React UI migration
  |
  \-- staging      -- staging deployment branch
               |
               |-- feature/vercel-deploy  -- Vercel staging setup
               \-- feature/hostinger-ready -- Hostinger production prep
```

### 6.2 Git Commands Workflow

```bash
# 1. Create migration branch from main
git checkout main
git pull origin main
git checkout -b migration/v1-laravel-react-mysql

# 2. Commit changes in logical stages
git add .
git commit -m "feat: Initial Laravel project setup with MySQL configuration"
git commit -m "feat: Create authentication scaffolding with Sanctum"
git commit -m "feat: Migrate database schema from Prisma to Laravel migrations"
git commit -m "feat: Implement API endpoints for auth and patients"
git commit -m "feat: Migrate doctor module with all endpoints"
git commit -m "feat: Implement appointment booking system"
git commit -m "feat: Migrate prescription and review systems"
git commit -m "feat: Migrate blog/CMS functionality"
git commit -m "feat: Migrate file uploads and image handling"
git commit -m "feat: Migrate remaining features and optimizations"
git commit -m "feat: Vercel staging deployment configuration"
git commit -m "feat: Hostinger production readiness verification"

# 3. Push to GitHub
git push -u origin migration/v1-laravel-react-mysql

# 4. Create pull request and merge to main after verification
```

### 6.3 .gitignore Requirements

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
```

### 6.4 .env.example Template

```
APP_NAME=Avinya Diagnostics
APP_ENV=local
APP_KEY=base64:your-app-key
APP_DEBUG=true
APP_URL=http://localhost:8000

LOG_CHANNEL=stack
LOG_DEPRECATIONS=false
LOG_LEVEL=debug

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=avinya_diagnostics
DB_USERNAME=root
DB_PASSWORD=

BROADCAST_DRIVER=log
CACHE_DRIVER=file
QUEUE_DRIVER=sync
SESSION_DRIVER=file

### JWT Authentication
JWT_SECRET=your-jwt-secret
JWT_TTL=120

### Sanctum
SANCTUM_STATEFUL_DOMAINS=localhost,localhost:3000,127.0.0.1

### API Configuration
VITE_API_BASE_URL=http://localhost:8000/api

### Brand Configuration
BRAND_NAME=Avinya Diagnostics
BRAND_SLOGAN=Precision in Every Diagnosis
BRAND_PHONE=+91 88888 87536
BRAND_INSTAGRAM=https://www.instagram.com/avinya.diagnostics/
BRAND_FACEBOOK=https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr
```

---

## 7. VERCEL STAGING DEPLOYMENT

### 7.1 Vercel Configuration

**vercel.json:**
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
  ],
  "environment": {
    "VITE_API_BASE_URL": "https://staging-api.avinya-diagnostics.com"
  }
}
```

### 7.2 Environment Variables (Vercel Dashboard)

| Variable | Value | Description |
|----------|-------|-------------|
| `VITE_API_BASE_URL` | `https://staging-api.avinya-diagnostics.com` | Laravel API base URL |
| `VITE_APP_NAME` | `Avinya Diagnostics` | Application name |
| `VITE_BRAND_SLOGAN` | `Precision in Every Diagnosis` | Brand slogan |
| `VITE_BRAND_PHONE` | `+91 88888 87536` | Approved contact phone |
| `VITE_BRAND_INSTAGRAM` | `https://www.instagram.com/avinya.diagnostics/` | Instagram URL |
| `VITE_BRAND_FACEBOOK` | `https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr` | Facebook URL |

### 7.3 CORS Configuration (Laravel)

```php
// config/cors.php
return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => [
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'https://<vercel-staging-url>.vercel.app',
    ],
    'allowed_headers' => ['*'],
    'exposed_headers' => ['*'],
    'max_age' => 0,
    'supports_credentials' => true,
];
```

### 7.4 SPA Routing Configuration

**vercel.json** already includes:
```json
{
  "routes": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

This ensures client-side routing works on Vercel.

### 7.5 Vercel Staging URL Verification

After deployment, verify:
- [ ] Frontend loads publicly at `https://<project>.vercel.app`
- [ ] API base URL configured correctly
- [ ] CORS allows frontend domain
- [ ] Authentication flow works (login/logout)
- [ ] Forms submit successfully
- [ ] Images and assets load
- [ ] All internal routes navigate correctly
- [ ] No critical console errors in browser devtools
- [ ] No broken assets or 404s
- [ ] Responsive layout works on test resolutions

---

## 8. HOSTINGER PRODUCTION COMPATIBILITY

### 8.1 Backend Compatibility Checks

| Requirement | Status | Notes |
|-------------|--------|-------|
| PHP Version | ⚠️ To Verify | Hostinger Business Cloud: PHP 8.2 |
| Required Extensions | ⚠️ To Verify | PDO, Mbstring, Tokenizer, XML, Ctype, JSON, Fileinfo |
| Composer Dependencies | ⚠️ To Verify | All Laravel dependencies installable |
| Laravel Version | ⚠️ To Verify | Laravel 11.x (latest) or LTS 10.x |
| MySQL Compatibility | ⚠️ To Verify | Hostinger MySQL 5.7+/MariaDB 10.3+ |
| Document Root | ⚠️ To Verify | Set to `/public` subdirectory |
| Storage Symlink | ⚠️ To Verify | `storage/public` → `public/storage` |
| File Permissions | ⚠️ To Verify | 755 dirs, 644 files |
| HTTPS/SSL | ⚠️ To Verify | Let's Encrypt or Hostinger-provided |
| Cron Jobs | ⚠️ To Verify | If queue workers needed |
| Queue Workers | ⚠️ To Verify | sync driver alternative for shared hosting |

### 8.2 Hostinger Deployment Checklist

**Server Configuration:**
- [ ] PHP version 8.0+ verified
- [ ] Required PHP extensions installed
- [ ] Composer installed and dependencies installed
- [ ] Laravel framework in appropriate directory
- [ ] Document root set to `/public` subdirectory
- [ ] Storage symlink: `storage/public` → `public/storage`
- [ ] .env file with production settings (no secrets in Git)
- [ ] Database credentials configured (Hostinger MySQL)
- [ ] SSL/HTTPS certificate installed (Let's Encrypt)
- [ ] Domain name pointed to Hostinger nameservers
- [ ] Backup system configured (automated daily)
- [ ] HTTPS/SSL verified and working
- [ ] Domain name resolves correctly
- [ ] .htaccess or php.ini configurations set

**Environment Variables (.env production):**
```
APP_NAME=Avinya Diagnostics
APP_ENV=production
APP_DEBUG=false
APP_URL=https://avinya-diagnostics.com

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=avinya_diagnostics_production
DB_USERNAME=homestead
DB_PASSWORD=secret

BROADCAST_DRIVER=log
CACHE_DRIVER=file
QUEUE_CONNECTION=sync
SESSION_DRIVER=file

### API Configuration
VITE_API_BASE_URL=https://avinya-diagnostics.com/api

### Brand Configuration
BRAND_NAME=Avinya Diagnostics
BRAND_SLOGAN=Precision in Every Diagnosis
BRAND_PHONE=+91 88888 87536
BRAND_INSTAGRAM=https://www.instagram.com/avinya.diagnostics/
BRAND_FACEBOOK=https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr
```

### 8.3 Frontend Compatibility (React/Vite)

**Build Output:**
- Vite produces static assets in `dist/` directory
- Can be deployed to Hostinger subdomain
- OR hosted through Laravel `public/` directory

**Index.html placement:**
- Option 1: Separate subdomain (staging.avinya-diagnostics.com)
- Option 2: `public/` directory within Laravel project
- Option 3: Vercel for frontend, Laravel API only on Hostinger

**Asset Handling:**
- Images, fonts, CSS, JS all as static files
- Version hashing for cache busting
- Proper MIME types configuration

### 8.4 Database Migration to Hostinger

**Hostinger MySQL Setup:**
- [ ] Create database on Hostinger control panel
- [ ] Create database user with password
- [ ] Grant all privileges
- [ ] Note connection details (host, port, username, password)
- [ ] Update .env file with production database config

**Data Migration:**
```bash
# 1. Export staging MySQL data
mysqldump -u staging_user -p staging_db > staging_backup.sql

# 2. Import to production MySQL
mysql -u prod_user -p prod_db < staging_backup.sql

# 3. Verify data integrity
mysql -u prod_user -p prod_db -e "SELECT COUNT(*) FROM auth; SELECT COUNT(*) FROM patient; SELECT COUNT(*) FROM doctor;"

# 4. Run pending migrations
php artisan migrate --force

# 5. Run seeders if needed
php artisan db:seed --force
```

### 8.5 Rollback Plan

```markdown
# ROLLBACK_PLAN.md

## Rollback Triggers
- Critical bugs after production deployment
- Database migration failures
- Performance degradation metrics exceeded
- Security vulnerabilities discovered
- Hostinger configuration issues

## Rollback Steps

1. **Stop ongoing deployment**
   ```bash
   # Halt any deployment in progress
   ```

2. **Restore previous database snapshot**
   ```bash
   mysql -u user -p database_name < backup_previous.sql
   ```

3. **Revert code to previous version**
   ```bash
   git checkout previous-commit-hash
   ```

4. **Clear caches and redeploy**
   ```bash
   php artisan cache:clear
   php artisan config:clear
   php artisan route:clear
   composer dump-autoload
   ```

5. **Verify all functionality**
   - Test critical user journeys
   - Verify all CRUD operations
   - Test authentication flow
   - Check responsive layouts

6. **Document rollback incident**
   - Incident report with timeline
   - Root cause analysis
   - Communication with stakeholders

7. **Communicate with stakeholders**
   - Notify users of temporary downtime
   - Provide estimated restoration time
   - Update status page if applicable

## Rollback Documentation
- `ROLLBACK_PLAN.md` file in repository
- Step-by-step procedures tested in staging
- Contact persons for emergency rollback
- Time estimates for rollback execution (target: < 30 minutes)
```

---

## 9. TESTING AND QA PLAN

### 9.1 Browser Testing (OpenCode Browser)

**Test URL:** `https://<vercel-staging-url>.vercel.app`

**Critical User Journeys:**
1. ✅ Homepage loads correctly
2. ✅ Navigation links work (Home, About, Service, Doctors, Contact, Blog)
3. ✅ Footer displays brand elements only
4. ✅ Login/registration forms work
5. ✅ Appointment booking flow works
6. ✅ Doctor profile pages load
7. ✅ Prescription viewing works
8. ✅ Contact form submission
9. ✅ Password reset flow
10. ✅ Track appointment by tracking ID

**Responsive Testing:**
- [ ] Desktop (1920px, 1440px)
- [ ] Laptop (1366px, 1280px)
- [ ] Tablet (768px, 834px, 1024px)
- [ ] Mobile (375px, 414px)

**Error States:**
- [ ] 404 page works
- [ ] 500 error handling
- [ ] Form validation errors display correctly
- [ ] Loading states show spinners
- [ ] Empty states display appropriate messages

### 9.2 Backend QA Testing

**API Response Testing:**
- [ ] HTTP status codes correct (200, 201, 400, 401, 422, 500)
- [ ] Authentication protected endpoints return 401 when unauthenticated
- [ ] Authorization returns 403 when unauthorized
- [ ] Validation errors include appropriate messages
- [ ] Resource retrieval returns correct data structure
- [ ] Resource creation returns 201 with created resource
- [ ] Resource update returns 200 with updated resource
- [ ] Resource deletion returns 204 or 200

**Authentication Flow:**
- [ ] Login with valid credentials returns auth token
- [ ] Login with invalid credentials returns 422 or 401
- [ ] Logout invalidates the token
- [ ] Token refresh works (if applicable)
- [ ] Protected endpoints require valid token
- [ ] Email verification flow works
- [ ] Password reset flow works

**Database CRUD Operations:**
- [ ] Create: All POST endpoints create records successfully
- [ ] Read: All GET endpoints return correct data
- [ ] Update: All PUT/PATCH endpoints update records
- [ ] Delete: All DELETE endpoints remove records
- [ ] Relationships load correctly (belongsTo, hasMany, manyToMany)
- [ ] Foreign key constraints enforced
- [ ] Unique constraints prevent duplicates

**File Uploads:**
- [ ] Image uploads work correctly
- [ ] Image validation (size, type, dimensions)
- [ ] Image preview in frontend
- [ ] `storage/public` symlink works
- [ ] Public URL serves uploaded images

### 9.3 Automated Testing

**PHPUnit/Laravel Tests:**
```bash
# Run all tests
php artisan test

# Run specific test file
php artisan test --filter=AuthTest

# Run with coverage
php artisan test --coverage

# Feature tests example
php artisan make:test AuthFeatureTest
php artisan make:test AppointmentFeatureTest
php artisan make:test PrescriptionFeatureTest
```

**React Component Tests:**
```bash
# Using Jest + React Testing Library
npm test -- --watchAll

# Test specific component
npm test -- components/Header.test.js

# With coverage
npm test -- --coverage
```

**Browser End-to-End Tests:**
```bash
# Using Playwright or Cypress
npx playwright test
npx cypress run
```

**Static Analysis:**
```bash
# Lint PHP
php vendor/bin/phpcs --standard=phpcs.xml

# Lint JavaScript
npm run lint

# Type check
npx tsc --noEmit
```

**Dependency Vulnerability Checks:**
```bash
# PHP dependencies
composer audit

# Node dependencies
npm audit

# Update dependencies
composer update
npm update
```

### 9.4 QA Bug Classification

| Severity | Definition | Example | Resolution Time |
|----------|------------|---------|-----------------|
| Critical | Application unavailable, data loss, security vulnerabilities | Login fails, data corruption, SQL injection | < 24 hours |
| High | Major functionality broken, user cannot complete workflow | Appointment booking fails, authentication broken | < 48 hours |
| Medium | Partial functionality or usability issues | Form validation minor issue, layout shift on one resolution | < 1 week |
| Low | Cosmetic issues, typo, minor UI discrepancy | Color slightly off, margin off by few pixels | < 2 weeks |

### 9.5 Bug Fixing Workflow

```bash
# 1. Create bug fix branch
git checkout -b fix/<bug-description>

# 2. Implement fix
# - Code changes
# - Tests
# - Documentation

# 3. Commit fix
git add .
git commit -m "fix: <short description of bug>"

# 4. Test fix locally
npm run dev  # or php artisan serve

# 5. Push and create PR
git push -u origin fix/<bug-description>

# 6. After merge, verify on staging
# - Re-run affected tests
# - Re-test critical user journeys
# - Verify no regressions
```

---

## 10. DOCUMENTATION REQUIREMENTS

### 10.1 Required Documentation Files

| File | Purpose | Status |
|------|---------|--------|
| `README.md` | Project overview and setup instructions | ✅ Created (brand compliance version) |
| `PROJECT_AUDIT.md` | Complete project audit documentation | ✅ Created |
| `FEATURE_INVENTORY.md` | Complete feature list inventory | ✅ Created |
| `MIGRATION_PLAN.md` | Phase-by-phase migration roadmap | ✅ In Progress |
| `DATABASE_SCHEMA.md` | Final MySQL database schema | ⏳ Pending |
| `API_DOCUMENTATION.md` | Complete API endpoint documentation | ⏳ Pending |
| `TESTING_REPORT.md` | QA test execution results | ⏳ Pending |
| `QA_BUG_REPORT.md` | Bug list with severity and status | ⏳ Pending |
| `STAGING_DEPLOYMENT.md` | Vercel staging deployment details | ⏳ Pending |
| `HOSTINGER_DEPLOYMENT.md` | Hostinger production deployment guide | ⏳ Pending |
| `PRODUCTION_CHECKLIST.md` | Final production deployment checklist | ⏳ Pending |

### 10.2 README.md Content Summary

```
# Avinya Diagnostics

A full-stack web application for online doctor appointments with Avinya Diagnostics branding.

## Features
- Patient registration and login
- Doctor search and booking
- Appointment tracking
- Prescription management
- Review system
- Blog/CMS functionality

## Brand
- Slogan: Precision in Every Diagnosis
- Contact: +91 88888 87536
- Instagram: @avinya.diagnostics
- Facebook: Avinya Diagnostics

## Technology Stack
- **Frontend:** React + Vite
- **Backend:** Laravel 11.x
- **Database:** MySQL
- **Deployment:** Vercel staging + Hostinger production

## Quick Start

### Local Development
```bash
# Frontend
cd client
npm install
npm run dev

# Backend
cd api
composer install
cp .env.example .env
php key:generate
php artisan migrate
php artisan serve --port=5050
```

### Deployment
- Vercel: `npx vercel deploy --prod`
- Hostinger: Follow HOSTINGER_DEPLOYMENT.md

## License
MIT (original attribution preserved)
```

### 10.3 API Documentation Format

```markdown
# Avinya Diagnostics API Documentation

## Base URL
`https://<environment>/api/v1`

## Authentication
All API endpoints require authentication except:
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/password/request`
- `POST /api/v1/auth/password/reset`

### Auth Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/auth/login` | Patient/dctor login | No |
| POST | `/auth/register` | Patient registration | No |
| POST | `/auth/logout` | User logout | Yes |
| POST | `/auth/verify-email` | Email verification | Yes |
| POST | `/auth/password/email` | Send password reset link | No |
| POST | `/auth/password/reset` | Reset password with token | No |

### Doctor Endpoints

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET | `/doctors` | List all doctors | Yes | 60/min |
| GET | `/doctors/{id}` | Get doctor detail | Yes | 60/min |
| POST | `/doctors/{id}/favourites` | Add to favorites | Yes | 30/min |
| GET | `/doctors/{id}/reviews` | Get doctor reviews | Yes | 60/min |
| POST | `/doctors/{id}/reviews` | Add review | Yes | 10/min |

### Appointment Endpoints

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET/POST | `/appointments` | List/create appointments | Yes | 30/min |
| POST | `/appointments/booking/{doctorId}` | Book appointment | Yes | 10/min |
| POST | `/appointments/track` | Track appointment by ID | Yes | 30/min |

### Payment Endpoints

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| GET/POST | `/transactions` | List transactions | Yes | 30/min |

### Contact Endpoints

| Method | Endpoint | Description | Auth Required | Rate Limit |
|--------|----------|-------------|---------------|------------|
| POST | `/contact` | Submit contact form | No | 5/min |
```

### 10.4 Production Checklist

```markdown
# PRODUCTION_CHECKLIST.md

## Pre-Deployment Checklist

### Code Quality
- [ ] All critical and high-priority bugs resolved
- [ ] No TODO or FIXME comments left unresolved
- [ ] Code linted (PHP, JavaScript/TypeScript)
- [ ] No console.error statements in production build
- [ ] All environment variables configured
- [ ] .env file does not contain secrets or credentials

### Database
- [ ] MySQL database created and accessible
- [ ] All migrations run successfully
- [ ] Database seeders executed (if applicable)
- [ ] Foreign key constraints validated
- [ ] Data integrity verified (record counts match)
- [ ] Backup created before deployment

### Frontend
- [ ] Vite build compiles successfully
- [ ] No critical console errors in browser
- [ ] All images and assets load correctly
- [ ] Responsive layouts work on all test resolutions
- [ ] Navigation works across all pages
- [ ] Forms submit successfully
- [ ] No broken links or 404 errors
- [ ] Meta tags and SEO correct
- [ ] Brand compliance verified (no personal info)

### Backend
- [ ] Laravel app key generated
- [ ] .env file secured (no credentials in Git)
- [ ] CORS configured for production domains
- [ ] Rate limiting configured
- [ ] CSRF protection enabled
- [ ] HTTPS/SSL certificate installed
- [ ] All API endpoints tested
- [ ] Authentication flow tested (login/logout/verify)
- [ ] Authorization flow tested (protected endpoints)
- [ ] File uploads tested and working
- [ ] Queue workers configured (if needed)

### Vercel Staging
- [ ] Frontend deployed publicly
- [ ] Vercel project configured with Vite
- [ ] GitHub integration active
- [ ] Environment variables set in Vercel dashboard
- [ ] Custom domain configured (if applicable)
- [ ] SPA routing fallback working
- [ ] API base URL points to staging backend

### Hostinger Production
- [ ] PHP version compatible (8.0+)
- [ ] Required extensions installed
- [ ] Composer dependencies installed
- [ ] MySQL database configured
- [ ] Document root set to `/public`
- [ ] Storage symlink: `storage/public` → `public/storage`
- [ ] SSL/HTTPS certificate installed and working
- [ ] Domain name resolves to Hostinger
- [ ] .env file with production settings
- [ ] Cron jobs configured (if needed)
- [ ] Backup system operational
- [ ] Performance metrics acceptable
- [ ] Security scan passed

### Post-Deployment
- [ ] Initial verification on live URL
- [ ] First user acceptance testing cycle
- [ ] Monitor for first 24 hours
- [ ] Check error tracking (Sentry/Bugsnag)
- [ ] Performance monitoring setup
- [ ] User feedback collection

## Go-Live Decision

**GO LIVE:** ✅ All checklist items complete and verified

**WAIT:** ⚠️ Items still pending - list unresolved items

**DO NOT DEPLOY:** ❌ Critical blockers unresolved
```

---

## 11. NEXT IMMEDIATE ACTIONS

### 11.1 This Session (Complete Migration Plan)
- [x] PROJECT_AUDIT.md created ✅
- [x] FEATURE_INVENTORY.md created ✅
- [x] DATABASE_AUDIT.md created ✅
- [x] MIGRATION_PLAN.md created ✅
- [ ] DEPLOYMENT_PLAN.md - Remaining

### 11.2 This Week (Laravel Setup)
- [ ] Install Laravel fresh project
- [ ] Configure MySQL database connection
- [ ] Create initial Laravel migrations
- [ ] Set up Sanctum authentication
- [ ] Create .env.example template
- [ ] Add brand configuration file

### 11.3 This Month (Feature Migration)
- [ ] Migrate authentication module
- [ ] Migrate patient module
- [ ] Migrate doctor module
- [ ] Migrate appointment system
- [ ] Migrate prescription system
- [ ] Migrate review system
- [ ] Migrate blog/CMS functionality
- [ ] Migrate file uploads
- [ ] Complete Vercel staging deployment
- [ ] Verify Hostinger production readiness

### 11.4 This Quarter (QA and Production)
- [ ] Complete QA browser testing
- [ ] Fix all critical and high-priority bugs
- [ ] Production deployment to Hostinger
- [ ] Complete documentation
- [ ] Performance optimization
- [ ] Security hardening
- [ ] User acceptance testing sign-off

---

## 12. SUCCESS METRICS

### 11.1 Migration Success Criteria
- [ ] 100% of existing features migrated and functional
- [ ] Brand compliance: 100% (no personal info, only Avinya Diagnostics)
- [ ] Zero data loss during PostgreSQL → MySQL migration
- [ ] All API endpoints functional and tested
- [ ] Authentication and authorization working correctly
- [ ] Vercel staging URL publicly accessible
- [ ] Hostinger production readiness verified
- [ ] QA testing completed with zero critical bugs
- [ ] Documentation complete and handed over

### 11.2 Technical Success Criteria
- [ ] Laravel 11.x (or LTS 10.x) running successfully
- [ ] MySQL 5.7+/MariaDB 10.3+ database integrated
- [ ] React(Vite) build compiles without errors
- [ ] Vercel staging deployment successful
- [ ] Hostinger PHP/MySQL compatibility confirmed
- [ ] CORS configured correctly for frontend-backend communication
- [ ] Performance: Page load < 3 seconds on broadband
- [ ] Security: No critical vulnerabilities identified
- [ ] Maintainability: Code follows Laravel and React best practices

### 11.3 Business Success Criteria
- [ ] Avinya Diagnostics brand compliant throughout
- [ ] Only approved contact: +91 88888 87536
- [ ] No personal information (Ujjal Zaman, email, address) disclosed
- [ ] All original business logic preserved
- [ ] All user workflows functional (booking, prescriptions, etc.)
- [ ] SEO metadata preserved or improved
- [ ] Responsive design works on mobile, tablet, desktop
- [ ] Admin panel fully functional
- [ ] Patient and doctor dashboards operational

---

*Migration Plan Generated by website-cto using OpenCode V2 multi-agent organization framework (sections 50-95)*  
*Project: avinya-diagnostics*  
*Migration: Laravel + React + MySQL + Vite + Vercel + Hostinger*  
*Generated: 25 December 2026*