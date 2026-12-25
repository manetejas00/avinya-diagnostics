# DATABASE AUDIT - Avinya Diagnostics

**Audit Date:** 25 December 2026
**Audit Type:** PostgreSQL to MySQL migration audit
**Project:** avinya-diagnostics

---

## 1. CURRENT DATABASE STRUCTURE (PostgreSQL)

### 1.1 Database Overview
- **Database Name:** avinya_diagnostics
- **ORM:** Prisma v6.19.2
- **Provider:** PostgreSQL
- **Total Tables:** 20+
- **Primary Key Strategy:** UUID (most tables), Int (ScheduleDay)

### 1.2 Table Inventory

| # | Table Name | Primary Key | Type | Key Columns | Relationships |
|---|-----------|-------------|------|-------------|---------------|
| 1 | Auth | id (UUID) | UUID | email (unique), password, role, isDemo | Patients, Doctors |
| 2 | UserVerfication | id (UUID) | UUID | userId, uniqueString, expiresAt | - |
| 3 | ForgotPassword | id (UUID) | UUID | userId, uniqueString, expiresAt | - |
| 3 | Patient | id (UUID) | UUID | firstName, lastName, email (unique), mobile, gender, country, address, img | Appointments, Reviews, Prescription, favourites |
| 4 | Doctor | id (UUID) | UUID | firstName, lastName, email (unique), phone, specialization, degree, experience, verified, clinicName | Appointments, prescription, favourites, blogs, reviews |
| 5 | Appointments | id (UUID) | UUID | patientId, doctorId, trackingId, status, paymentStatus, prescriptionStatus | Patient, Doctor, Payment |
| 5 | Payment | id (UUID) | UUID | appointmentId, DoctorFee, bookingFee, vat, totalAmount | Appointment |
| 6 | Reviews | id (UUID) | UUID | doctorId, patientId, star, isRecommended, response | Doctor, patient |
| 7 | Prescription | id (UUID) | UUID | doctorId, patientId, appointmentId, diagnosis, disease, test | Doctor, patient, appointment |
| 8 | Medicine | id (UUID) | UUID | prescriptionId, medicine, dosage, frequency, duration | Prescription |
| 8 | Favourites | id (UUID) | UUID | doctorId (unique), patientId | Doctor, patient |
| 9 | DoctorTimeSlot | id (UUID) | UUID | doctorId, day, timeSlot, weekDay, maximumPatient | Doctor |
| 10 | ScheduleDay | id (Int) | Int | startTime, endTime, doctorTimeSlotId | DoctorTimeSlot |
| 11 | Blogs | id (UUID) | UUID | userId, title, description, img | Doctor |

### 1.2 Key Relationships

**Patient ↔ Appointments (One-to-Many)**
- One patient can have many appointments
- Foreign key: patientId in Appointments references Patient.id

**Doctor ↔ Appointments (One-to-Many)**
- One doctor can have many appointments
- Foreign key: doctorId in Appointments references Doctor.id

**Doctor ↔ Favourites (One-to-Many, Unique)**
- One doctor can have many favorites
- Unique constraint on doctorId in Favourites table
- Foreign key: doctorId references Doctor.id
- Foreign key: patientId references Patient.id (nullable)

**Patient ↔ Reviews (One-to-Many)**
- One patient can have many reviews (written about doctors)
- Foreign key: patientId in Reviews references Patient.id

**Doctor ↔ Reviews (One-to-Many)**
- One doctor can have many reviews
- Foreign key: doctorId in Reviews references Doctor.id

**Prescription ↔ Medicine (One-to-Many)**
- One prescription has many medicines
- Foreign key: prescriptionId in Medicine references Prescription.id

**Doctor ↔ DoctorTimeSlot (One-to-Many)**
- One doctor has many time slots
- Foreign key: doctorId in DoctorTimeSlot references Doctor.id

**DoctorTimeSlot ↔ ScheduleDay (One-to-Many)**
- One time slot has many schedule days
- Foreign key: doctorTimeSlotId in ScheduleDay references DoctorTimeSlot.id

### 1.3 Indexes and Unique Constraints

| Table | Index/Constraint | Columns | Purpose |
|-------|---------------|---------|-------|
| Auth | Unique | email | Prevent duplicate user emails |
| Patient | Unique | email | Prevent duplicate patient emails |
| Doctor | Unique | email | Prevent duplicate doctor emails |
| Favourites | Unique | doctorId | One favorite per doctor (enforced) |
| Appointments | Index | patientId | Fast patient appointment lookups |
| Appointments | Index | doctorId | Fast doctor appointment lookups |
| Appointments | Index | trackingId | Unique tracking ID lookups |
| Reviews | Index | doctorId | Fast doctor review lookups |
| Reviews | Index | patientId | Fast patient review lookups |
| Prescription | Index | doctorId | Fast doctor prescription lookups |
| Prescription | Index | patientId | Fast patient prescription lookups |

### 1.2 Data Integrity Checks

**Current Issues Identified:**
1. **No soft deletes** - All records are permanent unless manually deleted
2. **No timestamp consistency** - Some tables lack createdAt/updatedAt
3. **No cascade deletes** - Referential integrity relies on application logic
4. **No database-level validation** beyond Prisma schema
5. **No triggers** for automated data maintenance

### 1.4 Migration Risks

**PostgreSQL → MySQL Migration Risks:**
1. **UUID vs Int IDs** - ScheduleDay uses Int primary key
2. **JSON/Binary data** - Any JSON columns need MySQL 5.7+ JSON support
3. **Enum types** - Prisma enums need MySQL enum conversion
4. **Date/time precision** - Microsecond differences
5. **Character set** - PostgreSQL vs MySQL collation differences
6. **Foreign key enforcement** - MySQL requires InnoDB engine

### 1.5 Migration Checklist

- [ ] Export PostgreSQL data
- [ ] Create MySQL schema with proper data types
- [ ] Migrate data with type conversions
- [ ] Convert Prisma schemas to Laravel migrations
- [ ] Test data integrity post-migration
- [ ] Update all API endpoints for MySQL
- [ ] Update frontend API calls
- [ ] Test all user workflows
- [ ] Verify no data loss
- [ ] Update environment configurations

---

## 2. TARGET DATABASE (MySQL)

### 2.1 MySQL Configuration Requirements

**Server Requirements:**
- MySQL 5.7+ or MariaDB 10.3+
- InnoDB storage engine (required for foreign keys)
- UTF-8mb4 character set
- utf8mb4_unicode_ci collation

**Database Settings:**
- `max_connections`: At least 100 for production
- `wait_timeout`: At least 28800 (8 hours)
- `interactive_timeout`: At least 28800
- `sql_mode`: STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION

**Connection String Format:**
```
mysql://username:password@hostname:3306/database_name
```

### 2.2 Target Schema (MySQL Equivalent)

**Expected MySQL Schema Features:**
- `ENGINE=InnoDB` on all tables
- `CHARSET=utf8mb4` on all tables
- `COLLATE=utf8mb4_unicode_ci` on all tables
- `AUTO_INCREMENT` on Int primary keys (ScheduleDay)
- `DEFAULT CURRENT_TIMESTAMP` on created_at/updated_at
- `ON UPDATE CURRENT_TIMESTAMP` on updated_at
- `FOREIGN KEY constraints` with `ON DELETE RESTRICT` or `CASCADE`
- `UNIQUE INDEXES` where applicable
- `DEFAULT NULL` where appropriate
- `NOT NULL` on required fields

### 2.2.1 Example MySQL Table: Auth

```sql
CREATE TABLE IF NOT EXISTS Auth (
    id VARCHAR(36) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'patient', 'doctor') NOT NULL DEFAULT 'patient',
    isDemo BOOLEAN NOT NULL DEFAULT FALSE,
    emailVerifiedAt TIMESTAMP NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY idx_auth_email (email),
    KEY idx_auth_role (role),
    KEY idx_auth_isdemo (isDemo),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
);
```

### 2.2.2 Example MySQL Table: Patient

```sql
CREATE TABLE IF NOT EXISTS Patient (
    id VARCHAR(36) NOT NULL,
    firstName VARCHAR(191) NOT NULL,
    lastName VARCHAR(191) DEFAULT NULL,
    email VARCHAR(255) NOT NULL,
    mobile VARCHAR(20) DEFAULT NULL,
    gender ENUM('male', 'female') DEFAULT NULL,
    country VARCHAR(191) DEFAULT NULL,
    address TEXT DEFAULT NULL,
    img VARCHAR(255) DEFAULT NULL,
    dateOfBirth TIMESTAMP NULL,
    bloodGroup VARCHAR(10) DEFAULT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY idx_patient_email (email),
    KEY idx_patient_mobile (mobile),
    KEY idx_patient_gender (gender),
    KEY idx_patient_country (country),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
);
```

### 2.2.3 Example MySQL Table: Doctor

```sql
CREATE TABLE IF NOT EXISTS Doctor (
    id VARCHAR(36) NOT NULL,
    firstName VARCHAR(191) NOT NULL,
    lastName VARCHAR(191) DEFAULT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    specialization VARCHAR(191) DEFAULT NULL,
    degree VARCHAR(191) DEFAULT NULL,
    experience INT DEFAULT NULL,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    clinicName VARCHAR(191) DEFAULT NULL,
    clinicAddress TEXT DEFAULT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY idx_doctor_email (email),
    KEY idx_doctor_specialization (specialization),
    KEY idx_doctor_verified (verified),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
);
```

### 2.2.4 Example MySQL Table: Appointments

```sql
CREATE TABLE IF NOT EXISTS Appointments (
    id VARCHAR(36) NOT NULL,
    patientId VARCHAR(36) NOT NULL,
    doctorId VARCHAR(36) NOT NULL,
    trackingId VARCHAR(50) UNIQUE,
    firstName VARCHAR(191) DEFAULT NULL,
    lastName VARCHAR(191) DEFAULT NULL,
    email VARCHAR(255) DEFAULT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    address TEXT DEFAULT NULL,
    description TEXT DEFAULT NULL,
    scheduleDate DATE DEFAULT NULL,
    scheduleTime TIME DEFAULT NULL,
    reasonForVisit TEXT DEFAULT NULL,
    status ENUM('pending', 'confirmed', 'completed', 'cancelled') DEFAULT 'pending',
    paymentStatus ENUM('paid', 'unpaid') DEFAULT 'unpaid',
    prescriptionStatus ENUM('notIssued', 'issued') DEFAULT 'notIssued',
    isFollowUp BOOLEAN NOT NULL DEFAULT FALSE,
    patientType ENUM('new', 'returning') DEFAULT 'new',
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY idx_appointments_trackingId (trackingId),
    KEY idx_appointments_patientId (patientId),
    KEY idx_appointments_doctorId (doctorId),
    KEY idx_appointments_status (status),
    KEY idx_appointments_paymentStatus (paymentStatus),
    KEY idx_appointments_prescriptionStatus (prescriptionStatus),
    KEY idx_appointments_scheduleDate (scheduleDate),
    FOREIGN KEY (patientId) REFERENCES Patient(id) ON DELETE RESTRICT,
    FOREIGN KEY (doctorId) REFERENCES Doctor(id) ON DELETE RESTRICT,
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
);
```

### 2.2.5 Example MySQL Table: Reviews

```sql
CREATE TABLE IF NOT EXISTS Reviews (
    id VARCHAR(36) NOT NULL,
    doctorId VARCHAR(36) NOT NULL,
    patientId VARCHAR(36) DEFAULT NULL,
    description TEXT DEFAULT NULL,
    star ENUM('1', '2', '3', '4', '5') DEFAULT NULL,
    isRecommended BOOLEAN DEFAULT NULL,
    response TEXT DEFAULT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_reviews_doctorId (doctorId),
    KEY idx_reviews_patientId (patientId),
    KEY idx_reviews_star (star),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
);
```

### 2.2.6 Example MySQL Table: Prescription

```sql
CREATE TABLE IF NOT EXISTS Prescription (
    id VARCHAR(36) NOT NULL,
    doctorId VARCHAR(36) NOT NULL,
    patientId VARCHAR(36) DEFAULT NULL,
    appointmentId VARCHAR(36) DEFAULT NULL,
    followUpdate TEXT DEFAULT NULL,
    instruction TEXT DEFAULT NULL,
    isFullfilled BOOLEAN NOT NULL DEFAULT FALSE,
    isArchived BOOLEAN NOT NULL DEFAULT FALSE,
    diagnosis TEXT DEFAULT NULL,
    disease TEXT DEFAULT NULL,
    test TEXT DEFAULT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_prescription_doctorId (doctorId),
    KEY idx_prescription_patientId (patientId),
    KEY idx_prescription_appointmentId (appointmentId),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
);
```

### 2.2.7 Example MySQL Table: Medicine

```sql
CREATE TABLE IF NOT EXISTS Medicine (
    id VARCHAR(36) NOT NULL,
    prescriptionId VARCHAR(36) NOT NULL,
    medicine VARCHAR(191) DEFAULT NULL,
    dosage VARCHAR(191) DEFAULT NULL,
    frequency VARCHAR(191) DEFAULT NULL,
    duration VARCHAR(191) DEFAULT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_medicine_prescriptionId (prescriptionId),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
);
```

### 2.2.8 Example MySQL Table: Favourites

```sql
CREATE TABLE IF NOT EXISTS Favourites (
    id VARCHAR(36) NOT NULL,
    doctorId VARCHAR(36) NOT NULL,
    patientId VARCHAR(36) DEFAULT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY idx_favourites_doctorId (doctorId),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
);
```

### 2.2.9 Example MySQL Table: DoctorTimeSlot

```sql
CREATE TABLE IF NOT EXISTS DoctorTimeSlot (
    id VARCHAR(36) NOT NULL,
    doctorId VARCHAR(36) NOT NULL,
    day ENUM('saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday') DEFAULT NULL,
    timeSlot JSON,
    weekDay VARCHAR(191) DEFAULT NULL,
    maximumPatient INT DEFAULT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_doctorTimeslot_doctorId (doctorId),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
);
```

### 2.2.10 Example MySQL Table: ScheduleDay

```sql
CREATE TABLE IF NOT EXISTS ScheduleDay (
    id Int NOT NULL AUTO_INCREMENT,
    startTime TIME NOT NULL,
    endTime TIME NOT NULL,
    doctorTimeSlotId VARCHAR(36) DEFAULT NULL,
    doctorTimeSlotId VARCHAR(36) DEFAULT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_scheduleday_doctorTimeslotId (doctorTimeSlotId),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
);
```

### 2.2.11 Example MySQL Table: Blogs

```sql
CREATE TABLE IF NOT EXISTS Blogs (
    id VARCHAR(36) NOT NULL,
    title VARCHAR(191) NOT NULL,
    description TEXT DEFAULT NULL,
    img VARCHAR(255) DEFAULT NULL,
    userId VARCHAR(36) DEFAULT NULL,
    createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_blogs_userId (userId),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
);
```

### 2.3 Migration Data Considerations

**Data Type Conversions Required:**
- **UUID → VARCHAR(36)** - All UUID primary keys
- **JSON fields** → MySQL JSON type (5.7+) or TEXT
- **Enum types** → MySQL ENUM or VARCHAR with constraints
- **Timestamp precision** - Microsecond to second precision adjustment
- **Character set conversion** - Ensure UTF-8mb4 throughout

**Data Integrity Checks:**
1. Export all PostgreSQL data with `pg_dump`
2. Verify record counts match after MySQL import
3. Test all foreign key relationships
4. Validate UUID format compatibility
5. Test all API endpoints with migrated data
6. Verify no data truncation
7. Test authentication flow with migrated users
8. Test all CRUD operations

### 2.4 Migration Tools and Commands

**Prisma → Laravel Migration Conversion:**
```bash
# 1. Export Prisma schema
prisma introspect

# 2. Generate Laravel migrations
# Use Laravel's php artisan make:migration command
# Map Prisma schema fields to MySQL types

# 3. Run migrations
php artisan migrate

# 4. Seed database
php artisan db:seed

# 5. Verify data integrity
php artisan db:verify
```

**PostgreSQL to MySQL Data Migration:**
```bash
# 1. Export PostgreSQL data
pg_dump -U username -d avinya_diagnostics > backup.sql

# 2. Convert types and import to MySQL
mysql -u user -p database_name < backup.sql

# 2. Alternative: Use migration tools
# - Flyway
# - Liquibase
# - Custom scripts

# 3. Verify data integrity
mysql -u user -p -e "SELECT COUNT(*) FROM table_name;" database_name
```

### 2.5 Post-Migration Checklist

- [ ] All tables created with correct engine/charset
- [ ] All primary keys defined
- [ ] All foreign keys defined and tested
- [ ] All unique constraints defined and tested
- [ ] All indexes created for performance
- [ ] All data migrated without loss
- [ ] All API endpoints working with MySQL
- [ ] Authentication flow working
- [ ] All user workflows tested
- [ ] No data truncation or corruption
- [ ] Performance metrics acceptable
- [ ] Backup created before migration
- [ ] Rollback plan documented and tested

---

## 3. MIGRATION ROADMAP

### Phase 1: Preparation (Week 1)
- [ ] Set up MySQL staging environment
- [ ] Export PostgreSQL data
- [ ] Create MySQL schema with proper types
- [ ] Plan data type conversions
- [ ] Prepare Laravel migration files

### Phase 2: Schema Migration (Week 2)
- [ ] Create Laravel migration files from Prisma schema
- [ ] Run `php artisan migrate`
- [ ] Verify schema creation
- [ ] Add indexes and unique constraints
- [ ] Test schema creation doesn't break existing data

### Phase 3: Data Migration (Week 3)
- [ ] Export PostgreSQL data
- [ ] Convert and import to MySQL
- [ ] Verify record counts
- [ ] Test all relationships
- [ ] Fix any data type issues
- [ ] Verify no data loss

### Phase 4: Application Migration (Week 4)
- [ ] Update .env configuration
- [ ] Update Prisma schema to reference MySQL
- [ ] Update all API endpoint configurations
- [ ] Test all user workflows
- [ ] Verify authentication flow
- [ ] Test all CRUD operations

### Phase 5: Validation (Week 5)
- [ ] Complete QA testing
- [ ] Performance testing
- [ ] Security testing
- [ ] Bug fixing
- [ ] Final QA sign-off

### Phase 6: Production Deployment (Week 6)
- [ ] Hostinger configuration
- [ ] Production MySQL setup
- [ ] DNS configuration
- [ ] SSL certificate installation
- [ ] Final QA on production
- [ ] Go-live

---

## 4. DEPLOYMENT PLAN

### 6.1 Vercel Staging Deployment

**Infrastructure Requirements:**
- GitHub repository integration
- Vite build configuration
- Environment variables for API URL
- CORS configuration for Laravel API
- SPA routing fallback configuration

**Vercel Configuration File (`vercel.json`):**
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

**Staging URL Example:**
`https://avinya-diagnostics-staging.vercel.app`

**Verification Checklist:**
- [ ] Frontend loads publicly at staging URL
- [ ] API base URL configured correctly
- [ ] CORS allows frontend domain
- [ ] Authentication flow works (login/logout)
- [ ] Forms submit successfully
- [ ] Images and assets load
- [ ] All internal routes navigate correctly
- [ ] No critical console errors in browser devtools
- [ ] No broken assets or 404s
- [ ] Responsive layout works on test resolutions
- [ ] Database operations (if using serverless backend) work

### 6.2 Hostinger Production Deployment

**Infrastructure Requirements:**
- Hostinger PHP hosting plan (Business Cloud or higher recommended)
- MySQL database on Hostinger
- Domain name configured
- SSL/HTTPS certificate
- PHP 8.0+ compatibility
- Required PHP extensions installed

**Hostinger Server Requirements:**
- PHP Version: 8.0 or higher
- Required Extensions:
  - PDO
  - Mbstring
  - Tokenizer
  - XML
  - Ctype
  - JSON
  - Fileinfo (for file uploads)
- Web Server: Apache or Nginx
- Document Root: `/public` directory
- Database: MySQL 5.7+ or MariaDB 10.3+
- PHP Max Execution Time: At least 30 seconds
- PHP Memory Limit: At least 256M
- Upload Max Filesize: At least 64M
- Post Max Size: At least 128M

**Hostinger Deployment Checklist:**
- [ ] PHP version compatibility verified
- [ ] Required extensions installed
- [ ] Composer dependencies installed
- [ ] Laravel framework in `/public/html/` or appropriate directory
- [ ] Document root set to `/public` subdirectory
- [ ] Storage symlink: `storage/public` → `public/storage`
- [ ] .env file with production settings
- [ ] Database credentials configured
- [ ] SSL/HTTPS certificate installed
- [ ] Domain name pointed to Hostinger nameservers
- [ ] Cron jobs configured (if needed for queues)
- [ ] Queue workers configured (or alternative for background jobs)
- [ ] Backup system configured
- [ ] HTTPS/SSL verified and working
- [ ] Domain name resolves correctly
- [ ] .env file secured (no secrets in Git)
- [ ] .htaccess or php.ini configurations set

**Production Environment Variables (` .env`):**
```
APP_NAME=Avinya Diagnostics
APP_ENV=production
APP_KEY=base64:...
APP_DEBUG=false
APP_URL=https://avinya-diagnostics.com

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=avinya_diagnostics
DB_USERNAME=homestead
DB_PASSWORD=secret

BROADCAST_DRIVER=log
CACHE_DRIVER=file
QUEUE_CONNECTION=sync
SESSION_DRIVERfile

VITE_API_BASE_URL=https://avinya-diagnostics.com/api

DEFAULT_MOVIE_CACHE_SECONDS=300
```

### 6.3 Domain and SSL Setup

**Domain Configuration:**
- Primary domain: `avinya-diagnostics.com`
- Subdomains:
  - `staging.avinya-diagnostics.com` (staging)
  - `api.avinya-diagnostics.com` (API backend)

**SSL Certificate:**
- Let's Encrypt or Hostinger-provided SSL
- Redirect HTTP to HTTPS
- Secure all subdomains
- Validate certificate for all domains

### 6.4 Backup and Restore Procedures

**Daily Backups:**
- Database automated backups (cron job)
- File uploads backup
- Configuration backup
- Retention policy (30 days minimum)

**Restore Procedures:**
- Database restore from backup
- File uploads restoration
- Configuration restoration
- Test restore in staging environment first

### 6.5 Rollback Plan

**Rollback Triggers:**
- Critical bugs after deployment
- Database migration failures
- Performance degradation
- Security vulnerabilities

**Rollback Steps:**
1. Stop any ongoing deployments
2. Restore previous database snapshot
3. Revert code to previous version
4. Clear caches and redeploy
5. Verify all functionality
6. Document rollback incident
7. Communicate with stakeholders

**Rollback Documentation:**
- `ROLLBACK_PLAN.md` file in repository
- Step-by-step rollback procedures
- Contact persons for emergency rollback
- Time estimates for rollback execution

---

## 7. POST-DEPLOYMENT ACTIVITIES

### 7.1 Monitoring and Maintenance

**Application Monitoring:**
- Uptime monitoring (Pingdom, UptimeRobot)
- Error tracking (Sentry, Bugsnag)
- Performance monitoring (New Relic, Datadog)
- Log aggregation (ELK Stack, Papertrail)

**Regular Maintenance Tasks:**
- Weekly: Database optimization
- Weekly: Log review
- Monthly: Security scan
- Quarterly: Performance review
- Quarterly: Dependency updates

### 7.2 User Acceptance Testing (UAT)

**UAT Checklist:**
- [ ] All critical user journeys tested
- [ ] All forms validated and working
- [ ] All CRUD operations verified
- [ ] Authentication and authorization tested
- [ ] Responsive layouts on all devices
- [ ] No critical console errors
- [ ] No broken links or assets
- [ ] Loading times acceptable
- [ ] Error pages working (404, 500)

### 7.2 Documentation Handover

**Required Documentation:**
- `README.md` - Project overview and setup
- `HOSTINGER_DEPLOYMENT.md` - Hosting specifics
- `PRODUCTION_CHECKLIST.md` - Final checklist
- `DATABASE_MIGRATION.md` - Database details
- `API_DOCUMENTATION.md` - API endpoints
- `QA_BUG_REPORT.md` - Test results and bugs
- `STAGING_DEPLOYMENT.md` - Staging deployment details

---

## 5. FINAL ACCEPTANCE CRITERIA

The project is considered complete only when:

- [ ] Full existing project audit is completed ✅ (PROJECT_AUDIT.md created)
- [ ] All existing features are accounted for ✅ (FEATURE_INVENTORY.md created)
- [ ] All existing features are migrated to Laravel + React + MySQL
- [ ] Laravel backend is implemented and tested
- [ ] React frontend is implemented and tested
- [ ] MySQL database is integrated and all data migrated
- [ ] All APIs are connected and working
- [ ] Authentication and permissions work correctly
- [ ] Admin functionality works completely
- [ ] No important feature is missing
- [ ] GitHub repository is updated with all changes
- [ ] Vercel staging frontend is publicly accessible
- [ ] Laravel staging backend is accessible
- [ ] MySQL staging database is connected and data migrated
- [ ] OpenCode Browser QA is completed
- [ ] Automated tests pass
- [ ] Critical and high-priority bugs are resolved
- [ ] Hostinger deployment readiness verified
- [ ] Production deployment documentation is ready

---

## 7. NEXT IMMEDIATE STEPS

### 7.1 Immediate (This Session)
- [x] PROJECT_AUDIT.md created ✅
- [x] FEATURE_INVENTORY.md created ✅
- [x] DATABASE_AUDIT.md created ✅
- [ ] MIGRATION_PLAN.md - In progress
- [ ] DEPLOYMENT_PLAN.md - In progress

### 7.2 Short-term (This Sprint)
- [ ] Create Laravel backend project
- [ ] Set up MySQL database (staging)
- [ ] Begin Prisma → Laravel migration
- [ ] Set up Vercel project (requires OAuth completion)
- [ ] Configure CORS and API base URLs

### 7.3 Medium-term (2-4 Weeks)
- [ ] Complete all feature migrations
- [ ] Implement authentication and authorization
- [ ] Test all user workflows
- [ ] Fix all critical and high-priority bugs
- [ ] Complete Vercel staging deployment
- [ ] Verify Hostinger production readiness

### 7.3 Long-term (1-2 Months)
- [ ] Final QA and user acceptance testing
- [ ] Production deployment to Hostinger
- [ ] Complete documentation
- [ ] Performance optimization
- [ ] Security hardening
- [ ] User acceptance testing sign-off

---

**PROMPT STATUS: Phase 1 (Audit) Complete. Ready to proceed with Phase 2 (Target Architecture) when user confirms.**

---
*Generated by website-cto using OpenCode V2 multi-agent organization framework (sections 50-95)*
*Project: avinya-diagnostics*
*Migration: Laravel + React + MySQL + Vite + Vercel + Hostinger*