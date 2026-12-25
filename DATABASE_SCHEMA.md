# DATABASE SCHEMA - Avinya Diagnostics

**Schema Date:** 25 December 2026  
**Target Database:** MySQL 8.0+  
**ORM:** Laravel Eloquent  
**Charset:** utf8mb4_unicode_ci  
**Engine:** InnoDB  

---

## 1. OVERVIEW

This document defines the MySQL database schema for the Avinya Diagnostics application, migrated from the existing PostgreSQL/Prisma schema. All tables use proper relational design with foreign keys, indexes, and constraints.

### 1.1 Design Principles

| Principle | Description |
|-----------|-------------|
| **Relational Integrity** | All relationships enforced via foreign keys |
| **Data Normalization** | 3NF (Third Normal Form) where applicable |
| **No Hardcoded Dynamic Data** | All data from database, not code |
| **Proper Indexes** | Indexes on foreign keys and frequently queried columns |
| **Unique Constraints** | On email fields and critical unique fields |
| **Soft Deletes** | On tables where appropriate (appointments, reviews, prescriptions) |
| **Timestamps** | created_at and updated_at on all tables |
| **UUID Primary Keys** | For all main entity tables |
| **InnoDB Engine** | Required for foreign key support |

### 1.2 Character Set & Collation

| Element | Setting |
|---------|---------|
| Database Charset | `utf8mb4` |
| Database Collation | `utf8mb4_unicode_ci` |
| Table Charset | `utf8mb4` |
| Table Collation | `utf8mb4_unicode_ci` |
| Column Charset | `utf8mb4` (where text/vchar needed) |
| Column Collation | `utf8mb4_unicode_ci` |

---

## 2. TABLE SCHEMA DEFINITIONS

### 2.1 auth_users (renamed from Prisma Auth)

```sql
CREATE TABLE IF NOT EXISTS auth_users (
    id VARCHAR(36) NOT NULL,
    name VARCHAR(191) NOT NULL,
    email VARCHAR(255) NOT NULL,
    email_verified_at TIMESTAMP NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'patient', 'doctor') NOT NULL DEFAULT 'patient',
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    remember_token VARCHAR(100) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY unique_auth_users_email (email),
    KEY idx_auth_users_role (role),
    KEY idx_auth_users_is_demo (is_demo),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Rationale:** Renamed from `Auth` to `auth_users` to avoid reserv keyword issues and follow Laravel conventions.

---

### 2.2 patients

```sql
CREATE TABLE IF NOT EXISTS patients (
    id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    first_name VARCHAR(191) NOT NULL,
    last_name VARCHAR(191) DEFAULT NULL,
    email VARCHAR(255) NOT NULL,
    mobile VARCHAR(20) DEFAULT NULL,
    gender ENUM('male', 'female', 'other') DEFAULT NULL,
    country VARCHAR(191) DEFAULT NULL,
    address TEXT DEFAULT NULL,
    date_of_birth TIMESTAMP NULL,
    blood_group VARCHAR(10) DEFAULT NULL,
    img VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY unique_patients_email (email),
    UNIQUE KEY unique_patients_mobile (mobile),
    KEY idx_patients_user_id (user_id),
    KEY idx_patients_gender (gender),
    KEY idx_patients_country (country),
    KEY idx_patients_blood_group (blood_group),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci,
    CONSTRAINT fk_patients_user foreign key (user_id) references auth_users(id) on delete cascade
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Rationale:** Patient profiles linked to auth users via user_id. Unique constraints on email and mobile.

---

### 2.3 doctors

```sql
CREATE TABLE IF NOT EXISTS doctors (
    id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    first_name VARCHAR(191) NOT NULL,
    last_name VARCHAR(191) DEFAULT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    specialization VARCHAR(191) DEFAULT NULL,
    degree VARCHAR(191) DEFAULT NULL,
    experience INT DEFAULT NULL,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    clinic_name VARCHAR(191) DEFAULT NULL,
    clinic_address TEXT DEFAULT NULL,
    img VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY unique_doctors_email (email),
    KEY idx_doctors_specialization (specialization),
    KEY idx_doctors_verified (verified),
    KEY idx_doctors_experience (experience),
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci,
    CONSTRAINT fk_doctors_user foreign key (user_id) references auth_users(id) on delete cascade
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Rationale:** Doctor profiles linked to auth users. Extensive fields from original Prisma schema preserved.

---

### 2.4 appointments

```sql
CREATE TABLE IF NOT EXISTS appointments (
    id VARCHAR(36) NOT NULL,
    patient_id VARCHAR(36) NOT NULL,
    doctor_id VARCHAR(36) NOT NULL,
    tracking_id VARCHAR(50) UNIQUE,
    first_name VARCHAR(191) DEFAULT NULL,
    last_name VARCHAR(191) DEFAULT NULL,
    email VARCHAR(255) DEFAULT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    address TEXT DEFAULT NULL,
    description TEXT DEFAULT NULL,
    schedule_date DATE NOT NULL,
    schedule_time TIME NOT NULL,
    reason_for_visit TEXT DEFAULT NULL,
    status ENUM('pending', 'confirmed', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
    payment_status ENUM('paid', 'unpaid') NOT NULL DEFAULT 'unpaid',
    prescription_status ENUM('not_issued', 'issued') NOT NULL DEFAULT 'not_issued',
    is_follow_up BOOLEAN NOT NULL DEFAULT FALSE,
    patient_type ENUM('new', 'returning') NOT NULL DEFAULT 'new',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY unique_appointments_tracking_id (tracking_id),
    KEY idx_appointments_patient_id (patient_id),
    KEY idx_appointments_doctor_id (doctor_id),
    KEY idx_appointments_status (status),
    KEY idx_appointments_payment_status (payment_status),
    KEY idx_appointments_prescription_status (prescription_status),
    KEY idx_appointments_schedule_date (schedule_date),
    KEY idx_appointments_follow_up (is_follow_up),
    KEY idx_appointments_patient_type (patient_type),
    CONSTRAINT fk_appointments_patient foreign key (patient_id) references patients(id) on delete restrict,
    CONSTRAINT fk_appointments_doctor foreign key (doctor_id) references doctors(id) on delete restrict
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Rationale:** Core appointment table with all fields from original schema. Foreign keys to patients and doctors with restrict on delete (cannot delete patient/doctor if appointments exist).

---

### 2.5 payments

```sql
CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(36) NOT NULL,
    appointment_id VARCHAR(36) NOT NULL,
    payment_method ENUM('credit_card', 'debit_card', 'bank_transfer', 'cash', 'online') DEFAULT NULL,
    payment_type ENUM('consultation', 'treatment', 'follow_up', 'prescription') DEFAULT NULL,
    doctor_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    booking_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    vat DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    payment_date TIMESTAMP NULL,
    transaction_id VARCHAR(100) DEFAULT NULL,
    status ENUM('pending', 'completed', 'failed', 'refunded') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_payments_appointment_id (appointment_id),
    KEY idx_payments_status (status),
    KEY idx_payments_transaction_id (transaction_id),
    CONSTRAINT fk_payments_appointment foreign key (appointment_id) references appointments(id) on delete restrict
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Rationale:** Payment records linked to appointments. DECIMAL for monetary values with precision.

---

### 2.6 reviews

```sql
CREATE TABLE IF NOT EXISTS reviews (
    id VARCHAR(36) NOT NULL,
    doctor_id VARCHAR(36) NOT NULL,
    patient_id VARCHAR(36) DEFAULT NULL,
    description TEXT DEFAULT NULL,
    star ENUM('1', '2', '3', '4', '5') DEFAULT NULL,
    is_recommended BOOLEAN NOT NULL DEFAULT FALSE,
    response TEXT DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_reviews_doctor_id (doctor_id),
    KEY idx_reviews_patient_id (patient_id),
    KEY idx_reviews_star (star),
    CONSTRAINT fk_reviews_doctor foreign key (doctor_id) references doctors(id) on delete cascade,
    CONSTRAINT fk_reviews_patient foreign key (patient_id) references patients(id) on delete set null
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Rationale:** Doctor reviews written by patients. Cascade delete on doctor (remove reviews when doctor deleted), set null on patient (keep reviews if patient deleted).

---

### 2.7 prescriptions

```sql
CREATE TABLE IF NOT EXISTS prescriptions (
    id VARCHAR(36) NOT NULL,
    doctor_id VARCHAR(36) NOT NULL,
    patient_id VARCHAR(36) DEFAULT NULL,
    appointment_id VARCHAR(36) DEFAULT NULL,
    diagnosis TEXT DEFAULT NULL,
    disease TEXT DEFAULT NULL,
    test TEXT DEFAULT NULL,
    is_fulfilled BOOLEAN NOT NULL DEFAULT FALSE,
    is_archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_prescriptions_doctor_id (doctor_id),
    KEY idx_prescriptions_patient_id (patient_id),
    KEY idx_prescriptions_appointment_id (appointment_id),
    CONSTRAINT fk_prescriptions_doctor foreign key (doctor_id) references doctors(id) on delete cascade,
    CONSTRAINT fk_prescriptions_patient foreign key (patient_id) references patients(id) on delete set null,
    CONSTRAINT fk_prescriptions_appointment foreign key (appointment_id) references appointments(id) on delete set null
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Rationale:** Prescription records linked to doctor, patient, and optionally appointment. Fulfillment and archive status tracked.

---

### 2.8 medicines

```sql
CREATE TABLE IF NOT EXISTS medicines (
    id VARCHAR(36) NOT NULL,
    prescription_id VARCHAR(36) NOT NULL,
    medicine_name VARCHAR(191) NOT NULL,
    dosage VARCHAR(191) DEFAULT NULL,
    frequency VARCHAR(191) DEFAULT NULL,
    duration VARCHAR(191) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_medicines_prescription_id (prescription_id),
    CONSTRAINT fk_medicines_prescription foreign key (prescription_id) references prescriptions(id) on delete cascade
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Rationale:** Medicines prescribed, linked to prescriptions with cascade delete.

---

### 2.9 favourites

```sql
CREATE TABLE IF NOT EXISTS favourites (
    id VARCHAR(36) NOT NULL,
    doctor_id VARCHAR(36) NOT NULL,
    patient_id VARCHAR(36) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY unique_favourites_doctor_patient (doctor_id, patient_id),
    KEY idx_favourites_doctor_id (doctor_id),
    KEY idx_favourites_patient_id (patient_id),
    CONSTRAINT fk_favourites_doctor foreign key (doctor_id) references doctors(id) on delete cascade,
    CONSTRAINT fk_favourites_patient foreign key (patient_id) references patients(id) on delete cascade
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Rationale:** Patient favorite doctors with unique constraint on (doctor_id, patient_id) - one favorite per doctor-patient pair. Cascade delete on both doctor and patient.

---

### 2.10 doctor_time_slots

```sql
CREATE TABLE IF NOT EXISTS doctor_time_slots (
    id VARCHAR(36) NOT NULL,
    doctor_id VARCHAR(36) NOT NULL,
    day ENUM('sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday') NOT NULL,
    time_slot JSON NOT NULL,
    week_day VARCHAR(191) DEFAULT NULL,
    maximum_patient INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_doctor_timeslot_doctor_id (doctor_id),
    CONSTRAINT fk_doctor_timeslot_doctor foreign key (doctor_id) references doctors(id) on delete cascade
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Rationale:** Doctor availability time slots. Day as ENUM, time_slot stored as JSON for flexibility.

---

### 2.11 schedule_days

```sql
CREATE TABLE IF NOT EXISTS schedule_days (
    id INT NOT NULL AUTO_INCREMENT,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    doctor_time_slot_id VARCHAR(36) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_scheduleday_doctorTimeslotId (doctor_time_slot_id),
    CONSTRAINT fk_scheduleday_doctorTimeslot foreign key (doctor_time_slot_id) references doctor_time_slots(id) on delete cascade
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci AUTO_INCREMENT=1;
```

**Rationale:** Schedule days linked to time slots. Auto-increment ID since original used Int primary key.

---

### 2.12 blogs

```sql
CREATE TABLE IF NOT EXISTS blogs (
    id VARCHAR(36) NOT NULL,
    doctor_id VARCHAR(36) NOT NULL,
    title VARCHAR(191) NOT NULL,
    description TEXT DEFAULT NULL,
    img VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_blogs_doctor_id (doctor_id),
    CONSTRAINT fk_blogs_doctor foreign key (doctor_id) references doctors(id) on delete cascade
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

**Rationale:** Doctor/blog posts linked to doctors. Image optional for blog illustrations.

---

## 3. INDEXES SUMMARY

| Table | Index Name | Columns | Type |
|-------|-----------|---------|------|
| auth_users | unique_auth_users_email | email | UNIQUE |
| patients | unique_patients_email | email | UNIQUE |
| patients | unique_patients_mobile | mobile | UNIQUE |
| doctors | unique_doctors_email | email | UNIQUE |
| appointments | unique_appointments_tracking_id | tracking_id | UNIQUE |
| appointments | idx_appointments_patient_id | patient_id | INDEX |
| appointments | idx_appointments_doctor_id | doctor_id | INDEX |
| appointments | idx_appointments_status | status | INDEX |
| appointments | idx_appointments_schedule_date | schedule_date | INDEX |
| payments | idx_payments_appointment_id | appointment_id | INDEX |
| payments | idx_payments_status | status | INDEX |
| reviews | idx_reviews_doctor_id | doctor_id | INDEX |
| reviews | idx_reviews_patient_id | patient_id | INDEX |
| reviews | idx_reviews_star | star | INDEX |
| prescriptions | idx_prescriptions_doctor_id | doctor_id | INDEX |
| prescriptions | idx_prescriptions_patient_id | patient_id | INDEX |
| prescriptions | idx_prescriptions_appointment_id | appointment_id | INDEX |
| medicines | idx_medicines_prescription_id | prescription_id | INDEX |
| favourites | unique_favourites_doctor_patient | doctor_id, patient_id | UNIQUE |
| favourites | idx_favourites_doctor_id | doctor_id | INDEX |
| favourites | idx_favourites_patient_id | patient_id | INDEX |
| doctor_time_slots | idx_doctor_timeslot_doctor_id | doctor_id | INDEX |
| schedule_days | idx_scheduleday_doctorTimeslotId | doctor_time_slot_id | INDEX |
| blogs | idx_blogs_doctor_id | doctor_id | INDEX |

---

## 4. DATABASE MIGRATION FROM POSTGRESQL

### 4.1 Data Type Mapping Table

| Prisma Type | MySQL Equivalent | Notes |
|-------------|-----------------|-------|
| `UUID` | `VARCHAR(36)` | All UUID primary keys, use UUID function in Laravel |
| `String` | `VARCHAR(191)` or `VARCHAR(255)` | With unique constraints use 255 |
| `Int` | `INT UNSIGNED` | With AUTO_INCREMENT for auto-increment |
| `Boolean` | `BOOLEAN` | With DEFAULT FALSE |
| `DateTime` | `DATETIME(3)` | With DEFAULT CURRENT_TIMESTAMP |
| `Enum` | `ENUM('val1', 'val2')` | Or VARCHAR with application-level validation |
| `Json` | `JSON` | MySQL 5.7+ native JSON support |
| `Float` | `DECIMAL(10, 2)` | For monetary values |

### 4.2 UUID to MySQL Migration Strategy

**Laravel Approach (Recommended):**

```php
// In migration file
use Illuminate\Support\Facades\Schema;

Schema::create('doctors', function (Blueprint $table) {
    $table->uuid('id')->default(uniance::raw('(uuid())'));
    // ... other columns
});
```

**Data Migration Example:**

```bash
# 1. Export PostgreSQL data
pg_dump -U tejasmane -d avinya_diagnostics -T "public.auth" -T "public.patient" -T "public.doctor" > backup.sql

# 2. Create MySQL database and schema
mysql -u root -p < create_schema.sql

# 3. Import data with type conversion
mysql -u root -p avinya_diagnostics < backup.sql

# 4. Verify data integrity
mysql -u root -p avinya_diagnostics -e "SELECT COUNT(*) FROM auth_users; SELECT COUNT(*) FROM patients; SELECT COUNT(*) FROM doctors;"

# 5. Run Laravel migrations to verify
php artisan migrate
```

### 4.3 Laravel Migration Generation

```bash
# Generate migration files
php artisan make:migration create_auth_users_table
php artisan make:migration create_patients_table
php artisan make:migration create_doctors_table
php artisan make:migration create_appointments_table
php artisan make:migration create_payments_table
php artisan make:migration create_reviews_table
php artisan make:migration create_prescriptions_table
php artisan make:migration create_medicines_table
php artisan make:migration create_favourites_table
php artisan make:migration create_doctor_time_slots_table
php artisan make:migration create_schedule_days_table
php artisan make:migration create_blogs_table

# Run all migrations
php artisan migrate

# Verify all tables created
php artisan migrate:status
```

### 4.4 Seeders Configuration

**Database Seeders Required:**

1. **Default User Roles Seeder** - admin, patient, doctor roles
2. **Brand Settings Seeder** - Avinya Diagnostics branding config
3. **Sample Data Seeder** - Optional: sample doctors, patients for testing

```bash
# Generate seeders
php artisan make:seeder RoleSeeder
php artisan make:seeder BrandSeeder
php artisan make:seeder DoctorSeeder
php artisan make:seeder PatientSeeder

# Run all seeders
php artisan db:seed

# Or run specific seeder
php artisan db:seed --class=RoleSeeder
```

**RoleSeeder Example:**

```php
public function run(): void
{
    // Create default roles if not exist
    $roles = ['admin', 'patient', 'doctor'];
    
    foreach ($roles as $role) {
        \App\Models\AuthUser::firstOrCreate(
            ['role' => $role],
            ['name' => ucfirst($role), 'email' => sprintf('%s@example.com', $role), 'password' => bcrypt('password')]
        );
    }
}
```

**BrandSeeder Example:**

```php
public function run(): void
{
    // Brand configuration stored in database or config file
    \App\Models\BrandSettings::create([
        'name' => 'Avinya Diagnostics',
        'slogan' => 'Precision in Every Diagnosis',
        'phone' => '+91 88888 87536',
        'instagram' => 'https://www.instagram.com/avinya.diagnostics/',
        'facebook' => 'https://www.facebook.com/share/1FSycvCcWF/?mibextid=wwXIfr',
        'color_primary' => '#081638',
        'color_accent' => '#FF7800',
        'color_success' => '#42B000',
        'color_background' => '#FFFFFF',
    ]);
}
```

---

## 5. ENTITY RELATIONSHIP DIAGRAM (ERD)

```
+----------------+      +----------------+      +----------------+
| auth_users     |      | patients       |      | doctors        |
| (users)        |      | (patient_id)   |      | (doctor_id)    |
+----------------+      +----------------+      +----------------+
| id (PK)        |      | id (PK)        |      | id (PK)        |
| email (UK)     |      | user_id (FK)   |      | user_id (FK)   |
| role           |      | first_name     |      | first_name     |
| password       |      | last_name      |      | last_name      |
| ...            |      | email          |      | email          |
+----------------+      | mobile         |      | phone          |
                       | gender         |      | specialization |
                       | ...            |      | degree         |
                       +----------------+      | experience     |
                                          +----------------+
                                                 |
                                                 |
                            +------------------+------------------+
                            |                      |
                            v                      v
+----------------+          +----------------+
| appointments   |          | payments       |
| (appointments) |          | (payments)     |
+----------------+          +----------------+
| id (PK)        |          | id (PK)        |
| patient_id (FK)|          | appointment_id (FK) |
| doctor_id (FK) |          | doctor_fee     |
| tracking_id (UK)|            | booking_fee    |
| status         |            | vat            |
| payment_status |            | total_amount   |
| prescription_  |            | payment_date   |
| status         |            | transaction_id |
| is_follow_up   |            | status         |
| patient_type   |            +----------------+
+----------------+

                            |
                            |
                            v
+----------------+      +----------------+
| reviews        |      | prescriptions  |
| (reviews)      |      | (prescriptions)|
+----------------+      +----------------+
| id (PK)        |      | id (PK)        |
| doctor_id (FK) |      | doctor_id (FK) |
| patient_id (FK)|      | patient_id (FK)|
| description    |      | appointment_id (FK) |
| star           |      | diagnosis      |
| is_recommended |      | disease        |
+----------------+      | test           |
                     +----------------+
                     
                            |
                            v
+----------------+      +----------------+
| medicines      |      | favourites     |
| (medicines)    |      | (favourites)   |
+----------------+      +----------------+
| id (PK)        |      | id (PK)        |
| prescription_id (FK) |    | doctor_id (FK) |
| medicine_name  |      | patient_id (FK)|
| dosage         |      | UNIQUE (doctor,patient) |
| frequency      |      +----------------+
| duration       |
+----------------+

                            |
                            v
+----------------+
| schedule_days  |
| (schedule_days)|
+----------------+
| id (PK, AI)    |
| start_time     |
| end_time       |
| doctor_time_slot_id (FK) |
+----------------+

                            |
                            v
+----------------+
| blogs          |
| (blogs)        |
+----------------+
| id (PK)        |
| doctor_id (FK) |
| title          |
| description    |
| img            |
+----------------+
```

---

## 6. MIGRATION ROADMAP

### 6.1 Phase 1: Schema Creation (Week 1)

```bash
# 1. Create MySQL database
mysql -u root -p
CREATE DATABASE avinya_diagnostics_production;
CREATE USER 'avinya_user'@'%' IDENTIFIED_by 'strong_password';
GRANT ALL PRIVILEGES ON avinya_diagnostics_production.* TO 'avinya_user'@'%';
FLUSH PRIVILEGES;
EXIT;

# 2. Generate Laravel migrations
php artisan make:migration create_all_tables

# 3. Run migrations
php artisan migrate

# 4. Verify schema
php artisan migrate:status

# 5. Check all tables
php artisan db:table-info
```

### 6.2 Phase 2: Data Migration (Week 2)

```bash
# 1. Export PostgreSQL data
pg_dump -U tejasmane -h localhost -d avinya_diagnostics \
  -T "public.auth" -T "public.patient" -T "public.doctor" \
  -T "public.appointments" -T "public.reviews" -T "public.prescriptions" \
  -T "public.medicines" -T "public.favourites" -T "public.doctor_time_slots" \
  -T "public.schedule_days" -T "public.blogs" > backup_postgresql.sql

# 2. Create MySQL schema
php artisan migrate

# 3. Import data (may need type conversion)
mysql -u avinya_user -p avinya_diagnostics_production < backup_postgresql.sql

# 4. Verify record counts
mysql -u avinya_user -p avinya_diagnostics_production -e
  "SELECT COUNT(*) FROM auth_users;
   SELECT COUNT(*) FROM patients;
   SELECT COUNT(*) FROM doctors;
   SELECT COUNT(*) FROM appointments;
   SELECT COUNT(*) FROM reviews;
   SELECT COUNT(*) FROM prescriptions;
   SELECT COUNT(*) FROM medicines;
   SELECT COUNT(*) FROM favourites;
   SELECT COUNT(*) FROM doctor_time_slots;
   SELECT COUNT(*) FROM schedule_days;
   SELECT COUNT(*) FROM blogs;"

# 5. Fix any data type issues
# Update records with invalid UUIDs, truncate text, etc.
```

### 6.3 Phase 3: Seeder Population (Week 3)

```bash
# 1 Run all seeders
php artisan db:seed

# 2. Verify seeded data
mysql -u avinya_user -p avinya_diagnostics_production -e
  "SELECT * FROM auth_users LIMIT 5;
   SELECT * FROM roles;"

# 3. Add sample data if needed
# Sample doctors, patients for development/testing
```

### 6.4 Phase 4: Relationship Validation (Week 4)

```bash
# 1. Test all foreign key constraints
# 2. Verify cascade/delete behaviors
# 3. Test relationship queries
# 4. Verify no orphaned records

# 2. Example queries:
# Check appointments with valid patient/doctor
mysql -u avinya_user -p avinya_diagnostics_production -e
  "SELECT a.id, p.first_name, d.first_name 
   FROM appointments a 
   JOIN patients p ON a.patient_id = p.id 
   JOIN doctors d ON a.doctor_id = d.id;

# Check reviews with valid doctor/patient
mysql -u avinya_user -p avinya_diagnostics_production -e
  SELECT r.id, p.first_name, d.first_name, r.star
  FROM reviews r
  JOIN patients p ON r.patient_id = p.id
  JOIN doctors d ON r.doctor_id = d.id;"

# 5. Verify unique constraints
mysql -u avinya_user -p avinya_diagnostics_production -e
  "SELECT email, COUNT(*) as cnt FROM auth_users GROUP BY email HAVING cnt > 1;"

# 6. Add missing indexes if performance is slow
```

---

## 7. DATABASE BACKUP AND RESTORE

### 7.1 Backup Procedure

```bash
# 1. Daily automated backup (cron job)
# In crontab:
0 2 * * * mysqldump -u avinya_user -p'password' avinya_diagnostics_production > /backups/avinya_diagnostics_$(date +\%F).sql

# 2. Manual backup
mysqldump -u avinya_user -p'password' avinya_diagnostics_production > backup_$(date +\%Y\%m\%d).sql

# 3. Compress backup
gzip backup_$(date +\%Y\%m\%d).sql

# 4. Verify backup
gunzip -t backup_$(date +\%Y\%m\%d).sql.gz
```

### 7.2 Restore Procedure

```bash
# 1. Restore from backup
mysql -u avinya_user -p'password' avinya_diagnostics_production < backup_2026_12_25.sql

# 2. Or restore compressed
zcat backup_2026_12_25.sql.gz | mysql -u avinya_user -p'password' avinya_diagnostics_production

# 3. Verify restoration
mysql -u avinya_user -p avinya_diagnostics_production -e "SELECT COUNT(*) FROM auth_users;"

# 4. Run migrations after restore (if schema changed)
php artisan migrate
```

### 7.3 Backup Retention Policy

| Duration | Backup Count | Storage |
|----------|-------------|---------|
| 7 days | Daily backups | `/backups/` on server |
| 30 days | Weekly backups | Separate directory |
| 90 days | Monthly backups | Cloud storage (S3) |
| 365 days | Yearly backups | Archive storage |

---

## 8. PERFORMANCE OPTIMIZATION

### 8.1 Recommended Indexes (Additional)

```sql
-- Composite indexes for common query patterns
CREATE INDEX idx_appointments_patient_date ON appointments(patient_id, schedule_date);
CREATE INDEX idx_appointments_doctor_date ON appointments(doctor_id, schedule_date);
CREATE INDEX idx_payments_appointment_date ON payments(appointment_id, payment_date);
CREATE INDEX idx_reviews_doctor_star ON reviews(doctor_id, star);
CREATE INDEX idx_prescriptions_patient_date ON prescriptions(patient_id, created_at);

-- Full-text search indexes (if needed)
ALTER TABLE reviews ADD FULLTEXT(description);
ALTER TABLE blogs ADD FULLTEXT(title, description);
```

### 8.2 Table Optimization

```bash
# Optimize all tables
php artisan db:optimize

# Or manually
mysql -u avinya_user -p avinya_diagnostics_production
  OPTIMIZE TABLE auth_users, patients, doctors, appointments, payments,
  reviews, prescriptions, medicines, favourites, doctor_time_slots,
  schedule_days, blogs;
```

### 8.3 Query Performance Tips

1. **Always use specific columns** instead of `SELECT *`
2. **Use LIMIT** for pagination
3. **Index foreign keys** used in JOIN conditions
4. **Avoid N+1 query problems** in Eloquent with `with()` eager loading
5. **Use whereRaw** only when necessary, prefer Eloquent query builder
6. **Cache frequent queries** using Redis or Laravel cache
7. **Use stored procedures** for complex repeated queries

---

## 9. SECURITY CONSIDERATIONS

### 9.1 Database Security

| Measure | Implementation |
|---------|---------------|
| **Connection Security** | Use TLS/SSL for database connections |
| **User Privileges** | Least privilege principle - only needed permissions |
| **Password Policy** | Strong passwords, rotate regularly |
| **Firewall** | MySQL only accessible from application server |
| **Query Logging** | Enable slow query log for performance monitoring |
| **Backup Encryption** | Encrypt database backups at rest |

### 9.2 Eloquent Security Practices

```php
// 1. Always use mass assignment protection
protected $guarded = ['id', 'created_at', 'updated_at'];
// Or define $fillable explicitly
protected $fillable = ['first_name', 'last_name', 'email', 'phone'];

// 2. Use hash passwords
use Illuminate\Support\Facades\Hash;
$user->password = Hash::make('plain_password');

// 3. Soft deletes instead of hard delete
use SoftDeletes;
// $model->delete(); -> $model->delete();

// 4. Scope queries properly
public function scopeActive($query) {
    return $query->where('status', 'active');
}

// 5. Never expose passwords in API responses
public function toArray($request) {
    $array = parent::toArray($request);
    unset($array['password']);
    unset($array['remember_token']);
    return $array;
}
```

### 9.3 SQL Injection Prevention

```php
// 1. Use Eloquent or Query Builder (parameterized queries)
$users = User::where('email', $email)->first();

// 2. Avoid raw SQL with user input
// Bad: DB::select("SELECT * FROM users WHERE email = '$email'");
// Good: User::where('email', $email)->first();

// 3. Use type-hort binding
$user = User::where('id', $id)->where('email', $email)->first();

// 4. Validate all input
$validated = $request->validate([
    'email' => 'required|email|max:255',
    'password' => 'required|min:8',
]);
```

---

## 10. ENVIRONMENT CONFIGURATION

### 10.1 Database .env Configuration

```env
# Database
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=avinya_diagnostics
DB_USERNAME=root
DB_PASSWORD=

# Database - Production (Hostinger)
# DB_HOST=sql212.infinityfree.com
# DB_PORT=3306
# DB_DATABASE=avinya_diagnostics_production
# DB_USERNAME=avinya_user
# DB_PASSWORD=your_password

# Database Charset
DB_CHARSET=utf8mb4
DB_COLLATE=utf8mb4_unicode_ci

# Database Prefix (optional)
DB_PREFIX=

# Database Strict Mode
DB_STRICT_MODE=true
```

### 10.2 Laravel Model Conventions

```php
// Example AuthUser Model
class AuthUser extends Authenticatable
{
    use HasFactory;
    use Notifiable;
    use SoftDeletes;  // optional

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'is_demo',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'is_demo' => 'boolean',
    ];

    // Accessor for full name
    public function getFullNameAttribute() {
        return $this->first_name . ' ' . $this->last_name;
    }

    // Mutator for email
    public function setEmailAttribute($value) {
        $this->attributes['email'] = strtolower($value);
    }
}
```

---

## 11. MIGRATION CHECKLIST

### 11.1 Pre-Migration

- [ ] MySQL database created and accessible
- [ ] Laravel migrations generated for all 12 tables
- [ ] Data types mapped correctly from Prisma to MySQL
- [ ] Foreign key constraints defined
- [ ] Unique constraints on email fields
- [ ] Indexes created for performance
- [ ] UUID primary keys configured correctly

### 11.2 Data Migration

- [ ] PostgreSQL data exported
- [ ] MySQL schema created
- [ ] Data imported with type conversions
- [ ] Record counts verified
- [ ] Foreign key relationships validated
- [ ] No data truncation or corruption
- [ ] Authentication users migrated correctly
- [ ] All records accessible via Laravel Tinker

### 11.3 Post-Migration

- [ ] All migrations run: `php artisan migrate:status` shows "migrated"
- [ ] Seeder data populated: `php artisan db:seed`
- [ ] Relationship queries tested
- [ ] CRUD operations working through API
- [ ] Authentication flow working (login/logout)
- [ ] No orphaned records (foreign key integrity)
- [ ] Unique constraints enforced (no duplicate emails)
- [ ] Backup created before migration
- [ ] Rollback plan tested

---

## 12. SCHEMA EVOLUTION

### 11.1 Adding New Tables

```bash
# 1. Generate migration
php artisan make:migration create_new_table

# 2. Edit migration up/down methods
Schema::create('new_table', function (Blueprint $table) {
    $table->id();
    $table->foreignId('doctor_id')->constrained()->onDelete('cascade');
    $table->timestamps();
});

// 3. Run migration
php artisan migrate
```

### 11.2 Adding New Columns

```bash
# 1. Generate migration
php artisan make:migration add_column_to_table

# 2. Edit migration
Schema::table('table_name', function (Blueprint $table) {
    $table->string('new_column')->after('existing_column');
});

// 3. Run migration
php artisan migrate
```

### 11.3 Renaming Columns

```bash
# 1. Generate migration
php artisan make:migration rename_column_in_table

# 2. Edit migration
Schema::table('table_name', function (Blueprint $table) {
    $table->renameColumn('old_column', 'new_column');
});

// 3. Run migration
php artisan migrate
```

### 11.4 Soft Deletes

```bash
# 1. Add $casts and $dates to model
class Appointment extends Model
{
    use SoftDeletes;
    protected $dates = ['deleted_at'];
    protected $fillable = ['...'];
}

// 2. Add migration column
Schema::table('appointments', function (Blueprint $table) {
    $table->softDeletes();
});

// 3. Run migration
php artisan migrate

# 4. Now soft delete works
$appointment->delete();  // Sets deleted_at instead of hard delete
Appointment::withTrashed()->get();  // Include soft-deleted
Appointment::onlyTrashed()->get();  // Only soft-deleted
```

---

*Database Schema Generated by website-cto using OpenCode V2 multi-agent organization framework (sections 50-95)*  
*Project: avinya-diagnostics*  
*Migration: Laravel + React + MySQL + Vite + Vercel + Hostinger*  
*Generated: 25 December 2026*