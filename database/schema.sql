-- Avinya Diagnostics — Test Path Lab Appointment Tracking & Laboratory Management System
-- MySQL 8.x schema (InnoDB, utf8mb4)
-- Run this file first, then database/seeders.sql.
--
-- NOTE: All seeded records and demo accounts are fictional and intended for
-- development / QA only. Replace demo data before any real production use.

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS crm_activities;
DROP TABLE IF EXISTS crm_leads;
DROP TABLE IF EXISTS crm_lead_sequences;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS rate_limits;
DROP TABLE IF EXISTS faqs;
DROP TABLE IF EXISTS contact_messages;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS report_files;
DROP TABLE IF EXISTS reports;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS sample_tracking;
DROP TABLE IF EXISTS laboratory_samples;
DROP TABLE IF EXISTS sample_collections;
DROP TABLE IF EXISTS collection_blocked_dates;
DROP TABLE IF EXISTS test_imports;
DROP TABLE IF EXISTS schema_migrations;
DROP TABLE IF EXISTS appointment_status_history;
DROP TABLE IF EXISTS appointment_tests;
DROP TABLE IF EXISTS appointments;
DROP TABLE IF EXISTS appointment_sequences;
DROP TABLE IF EXISTS laboratory_settings;
DROP TABLE IF EXISTS time_slots;
DROP TABLE IF EXISTS test_package_items;
DROP TABLE IF EXISTS test_packages;
DROP TABLE IF EXISTS tests;
DROP TABLE IF EXISTS test_categories;
DROP TABLE IF EXISTS collection_staff;
DROP TABLE IF EXISTS patient_family_members;
DROP TABLE IF EXISTS patients;
DROP TABLE IF EXISTS auth_tokens;
DROP TABLE IF EXISTS appointments;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS test_centers;
DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS permissions;
DROP TABLE IF EXISTS roles;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------------
-- Access control
-- ---------------------------------------------------------------------------
CREATE TABLE roles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  label VARCHAR(100) NOT NULL,
  description VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE permissions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(100) NOT NULL,
  label VARCHAR(150) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_permissions_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE role_permissions (
  role_id INT UNSIGNED NOT NULL,
  permission_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  KEY idx_role_permissions_permission (permission_id),
  CONSTRAINT fk_role_permissions_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE,
  CONSTRAINT fk_role_permissions_permission FOREIGN KEY (permission_id) REFERENCES permissions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id INT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(20) NULL,
  password_hash VARCHAR(255) NOT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  is_demo TINYINT(1) NOT NULL DEFAULT 0,
  last_login_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role_id),
  KEY idx_users_status (status),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Opaque bearer tokens (stored as SHA-256 hashes; never store raw tokens)
CREATE TABLE auth_tokens (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  last_used_at DATETIME NULL,
  revoked_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_auth_tokens_hash (token_hash),
  KEY idx_auth_tokens_user (user_id),
  KEY idx_auth_tokens_expires (expires_at),
  CONSTRAINT fk_auth_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Patients & staff
-- ---------------------------------------------------------------------------
CREATE TABLE patients (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NULL,
  full_name VARCHAR(150) NOT NULL,
  mobile VARCHAR(20) NOT NULL,
  email VARCHAR(190) NULL,
  gender ENUM('male','female','other') NULL,
  date_of_birth DATE NULL,
  address_line VARCHAR(255) NULL,
  city VARCHAR(100) NULL,
  state VARCHAR(100) NULL,
  pincode VARCHAR(10) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_patients_user (user_id),
  KEY idx_patients_mobile (mobile),
  KEY idx_patients_email (email),
  CONSTRAINT fk_patients_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE patient_family_members (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  patient_id INT UNSIGNED NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  relation VARCHAR(50) NOT NULL,
  gender ENUM('male','female','other') NULL,
  date_of_birth DATE NULL,
  mobile VARCHAR(20) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_family_patient (patient_id),
  CONSTRAINT fk_family_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE collection_staff (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NULL,
  name VARCHAR(150) NOT NULL,
  mobile VARCHAR(20) NOT NULL,
  email VARCHAR(190) NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_collection_staff_user (user_id),
  KEY idx_collection_staff_status (status),
  CONSTRAINT fk_collection_staff_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Catalogue: categories, tests, packages, slots, settings
-- ---------------------------------------------------------------------------
CREATE TABLE test_categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(140) NOT NULL,
  description TEXT NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_test_categories_slug (slug),
  KEY idx_test_categories_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE tests (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id INT UNSIGNED NOT NULL,
  code VARCHAR(40) NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT NULL,
  what_it_does TEXT NULL,
  why_it_is_done TEXT NULL,
  how_it_is_done TEXT NULL,
  sample_type VARCHAR(100) NOT NULL,
  sample_requirements TEXT NULL,
  preparation_instructions TEXT NULL,
  report_turnaround_hours INT UNSIGNED NOT NULL DEFAULT 24,
  price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  net_amount DECIMAL(10,2) NULL,
  standard_amount DECIMAL(10,2) NULL,
  markup_percent DECIMAL(6,2) NOT NULL DEFAULT 50.00,
  profit_amount DECIMAL(10,2) NULL,
  profit_margin_percent DECIMAL(6,2) NULL,
  discount_amount DECIMAL(10,2) NULL,
  discount_percent DECIMAL(6,2) NULL,
  pricing_status ENUM('valid','below_minimum_margin','incomplete') NOT NULL DEFAULT 'incomplete',
  home_collection_available TINYINT(1) NOT NULL DEFAULT 1,
  is_popular TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tests_code (code),
  KEY idx_tests_category (category_id),
  KEY idx_tests_status (status),
  KEY idx_tests_popular (is_popular),
  KEY idx_tests_pricing_status (pricing_status),
  CONSTRAINT fk_tests_category FOREIGN KEY (category_id) REFERENCES test_categories (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE test_packages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(160) NOT NULL,
  description TEXT NULL,
  price DECIMAL(10,2) NULL DEFAULT NULL,
  report_turnaround_hours INT UNSIGNED NULL DEFAULT NULL,
  home_collection_available TINYINT(1) NOT NULL DEFAULT 1,
  is_popular TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('draft','active','inactive') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_test_packages_slug (slug),
  KEY idx_test_packages_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE test_package_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  package_id INT UNSIGNED NOT NULL,
  test_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_package_test (package_id, test_id),
  KEY idx_package_items_test (test_id),
  KEY idx_package_items_deleted_at (deleted_at),
  CONSTRAINT fk_package_items_package FOREIGN KEY (package_id) REFERENCES test_packages (id) ON DELETE CASCADE,
  CONSTRAINT fk_package_items_test FOREIGN KEY (test_id) REFERENCES tests (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE time_slots (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  label VARCHAR(80) NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  max_appointments INT UNSIGNED NOT NULL DEFAULT 4,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_time_slots_label (label),
  KEY idx_time_slots_status (status),
  KEY idx_time_slots_deleted_at (deleted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE laboratory_settings (
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Per-year sequence for appointment reference numbers (TPL-YYYY-000001)
CREATE TABLE appointment_sequences (
  year SMALLINT UNSIGNED NOT NULL,
  last_number INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Appointments
-- ---------------------------------------------------------------------------
CREATE TABLE appointments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  appointment_ref VARCHAR(30) NOT NULL,
  patient_id INT UNSIGNED NOT NULL,
  contact_name VARCHAR(150) NULL,
  contact_mobile VARCHAR(20) NULL,
  alternate_mobile VARCHAR(20) NULL,
  booked_by_user_id INT UNSIGNED NULL,
  appointment_date DATE NOT NULL,
  time_slot_id INT UNSIGNED NOT NULL,
  collection_method ENUM('home_collection') NOT NULL DEFAULT 'home_collection',
  collection_address TEXT NULL,
  address_flat VARCHAR(100) NULL,
  address_building VARCHAR(150) NULL,
  address_street VARCHAR(190) NULL,
  address_area VARCHAR(150) NULL,
  address_city VARCHAR(100) NULL,
  address_state VARCHAR(100) NULL,
  address_pincode CHAR(6) NULL,
  latitude DECIMAL(9,6) NULL,
  longitude DECIMAL(9,6) NULL,
  special_instructions TEXT NULL,
  payment_method ENUM('cod','card','online','cash','pay_at_lab') NOT NULL DEFAULT 'pay_at_lab',
  payment_status ENUM('pending','paid','refunded') NOT NULL DEFAULT 'pending',
  status ENUM(
    'booking_confirmed',
    'appointment_scheduled',
    'collection_agent_assigned',
    'collector_on_the_way',
    'collector_arrived',
    'sample_collection_pending',
    'sample_collected',
    'sample_received',
    'testing_in_progress',
    'quality_check',
    'report_ready',
    'report_delivered',
    'cancelled'
  ) NOT NULL DEFAULT 'booking_confirmed',
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  collection_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  collection_agent_id INT UNSIGNED NULL,
  expected_report_at DATETIME NULL,
  cancelled_at DATETIME NULL,
  cancellation_reason VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_appointments_ref (appointment_ref),
  KEY idx_appointments_patient (patient_id),
  KEY idx_appointments_date (appointment_date),
  KEY idx_appointments_status (status),
  KEY idx_appointments_slot (time_slot_id),
  KEY idx_appointments_agent (collection_agent_id),
  KEY idx_appointments_payment (payment_status),
  KEY idx_appointments_method_date (collection_method, appointment_date),
  CONSTRAINT fk_appointments_patient FOREIGN KEY (patient_id) REFERENCES patients (id),
  CONSTRAINT fk_appointments_slot FOREIGN KEY (time_slot_id) REFERENCES time_slots (id),
  CONSTRAINT fk_appointments_agent FOREIGN KEY (collection_agent_id) REFERENCES collection_staff (id) ON DELETE SET NULL,
  CONSTRAINT fk_appointments_booked_by FOREIGN KEY (booked_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE appointment_tests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  appointment_id INT UNSIGNED NOT NULL,
  test_id INT UNSIGNED NULL,
  package_id INT UNSIGNED NULL,
  item_type ENUM('test','package') NOT NULL DEFAULT 'test',
  test_name VARCHAR(150) NOT NULL,
  test_code VARCHAR(40) NULL,
  sample_type VARCHAR(100) NULL,
  price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  standard_amount DECIMAL(10,2) NULL,
  discount_percent DECIMAL(6,2) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_appointment_tests_appointment (appointment_id),
  KEY idx_appointment_tests_test (test_id),
  KEY idx_appointment_tests_package (package_id),
  CONSTRAINT fk_appointment_tests_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE,
  CONSTRAINT fk_appointment_tests_test FOREIGN KEY (test_id) REFERENCES tests (id) ON DELETE SET NULL,
  CONSTRAINT fk_appointment_tests_package FOREIGN KEY (package_id) REFERENCES test_packages (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE appointment_status_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  appointment_id INT UNSIGNED NOT NULL,
  status ENUM(
    'booking_confirmed',
    'appointment_scheduled',
    'collection_agent_assigned',
    'collector_on_the_way',
    'collector_arrived',
    'sample_collection_pending',
    'sample_collected',
    'sample_received',
    'testing_in_progress',
    'quality_check',
    'report_ready',
    'report_delivered',
    'cancelled'
  ) NOT NULL,
  note VARCHAR(255) NULL,
  changed_by_user_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_status_history_appointment (appointment_id),
  KEY idx_status_history_status (status),
  CONSTRAINT fk_status_history_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE,
  CONSTRAINT fk_status_history_user FOREIGN KEY (changed_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Sample collection & laboratory processing
-- ---------------------------------------------------------------------------
CREATE TABLE sample_collections (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  appointment_id INT UNSIGNED NOT NULL,
  staff_id INT UNSIGNED NULL,
  sample_ref VARCHAR(40) NOT NULL,
  status ENUM('assigned','pending','collected','not_collected','rescheduled','received_at_lab') NOT NULL DEFAULT 'pending',
  scheduled_date DATE NOT NULL,
  scheduled_time VARCHAR(40) NULL,
  collection_address TEXT NULL,
  patient_contact VARCHAR(20) NOT NULL,
  sample_type VARCHAR(150) NULL,
  remarks TEXT NULL,
  handover_notes TEXT NULL,
  handed_over_at DATETIME NULL,
  handed_over_by_user_id INT UNSIGNED NULL,
  assigned_at DATETIME NULL,
  collected_at DATETIME NULL,
  received_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sample_collections_appointment (appointment_id),
  UNIQUE KEY uq_sample_collections_ref (sample_ref),
  KEY idx_sample_collections_staff (staff_id),
  KEY idx_sample_collections_status (status),
  KEY idx_sample_collections_date (scheduled_date),
  KEY idx_sample_collections_handed_by (handed_over_by_user_id),
  CONSTRAINT fk_sample_collections_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE,
  CONSTRAINT fk_sample_collections_staff FOREIGN KEY (staff_id) REFERENCES collection_staff (id) ON DELETE SET NULL,
  CONSTRAINT fk_sample_collections_handed_by FOREIGN KEY (handed_over_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dates the laboratory is closed for appointments (holidays / maintenance).
CREATE TABLE collection_blocked_dates (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  blocked_date DATE NOT NULL,
  reason VARCHAR(190) NULL,
  created_by_user_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_collection_blocked_dates_date (blocked_date),
  KEY idx_collection_blocked_dates_user (created_by_user_id),
  KEY idx_collection_blocked_dates_deleted_at (deleted_at),
  CONSTRAINT fk_blocked_dates_user FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Applied SQL migrations (see database/migrations/).
CREATE TABLE schema_migrations (
  filename VARCHAR(190) NOT NULL,
  applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (filename)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bulk diagnostic test import history (admin "Import Tests").
CREATE TABLE test_imports (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  filename VARCHAR(255) NOT NULL,
  file_type ENUM('csv','xlsx') NOT NULL,
  uploaded_by_user_id INT UNSIGNED NULL,
  duplicate_strategy ENUM('skip','update','new') NOT NULL DEFAULT 'skip',
  total_rows INT UNSIGNED NOT NULL DEFAULT 0,
  imported_count INT UNSIGNED NOT NULL DEFAULT 0,
  updated_count INT UNSIGNED NOT NULL DEFAULT 0,
  skipped_count INT UNSIGNED NOT NULL DEFAULT 0,
  failed_count INT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('processing','completed','partial','failed') NOT NULL DEFAULT 'processing',
  summary JSON NULL,
  errors JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_test_imports_user (uploaded_by_user_id),
  KEY idx_test_imports_created (created_at),
  CONSTRAINT fk_test_imports_user FOREIGN KEY (uploaded_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE sample_tracking (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  sample_collection_id INT UNSIGNED NOT NULL,
  status ENUM('assigned','pending','collected','not_collected','rescheduled','received_at_lab') NOT NULL,
  note VARCHAR(255) NULL,
  created_by_user_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sample_tracking_collection (sample_collection_id),
  CONSTRAINT fk_sample_tracking_collection FOREIGN KEY (sample_collection_id) REFERENCES sample_collections (id) ON DELETE CASCADE,
  CONSTRAINT fk_sample_tracking_user FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE laboratory_samples (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  appointment_id INT UNSIGNED NOT NULL,
  sample_ref VARCHAR(40) NOT NULL,
  sample_type VARCHAR(150) NOT NULL,
  status ENUM('pending','received','processing','quality_check','completed') NOT NULL DEFAULT 'pending',
  received_at DATETIME NULL,
  processed_by_user_id INT UNSIGNED NULL,
  remarks VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lab_samples_appointment (appointment_id),
  UNIQUE KEY uq_lab_samples_ref (sample_ref),
  KEY idx_lab_samples_status (status),
  CONSTRAINT fk_lab_samples_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE,
  CONSTRAINT fk_lab_samples_user FOREIGN KEY (processed_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Reports
-- ---------------------------------------------------------------------------
CREATE TABLE reports (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  appointment_id INT UNSIGNED NOT NULL,
  patient_id INT UNSIGNED NOT NULL,
  report_number VARCHAR(40) NOT NULL,
  status ENUM('pending','uploaded','verified','published','delivered') NOT NULL DEFAULT 'pending',
  verified_by_user_id INT UNSIGNED NULL,
  verified_at DATETIME NULL,
  published_at DATETIME NULL,
  delivered_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_reports_appointment (appointment_id),
  UNIQUE KEY uq_reports_number (report_number),
  KEY idx_reports_patient (patient_id),
  KEY idx_reports_status (status),
  CONSTRAINT fk_reports_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE,
  CONSTRAINT fk_reports_patient FOREIGN KEY (patient_id) REFERENCES patients (id),
  CONSTRAINT fk_reports_verified_by FOREIGN KEY (verified_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE report_files (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  report_id INT UNSIGNED NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  version INT UNSIGNED NOT NULL DEFAULT 1,
  uploaded_by_user_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_report_files_version (report_id, version),
  KEY idx_report_files_report (report_id),
  CONSTRAINT fk_report_files_report FOREIGN KEY (report_id) REFERENCES reports (id) ON DELETE CASCADE,
  CONSTRAINT fk_report_files_user FOREIGN KEY (uploaded_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Invoices & payments (simulated workflow for now)
-- ---------------------------------------------------------------------------
CREATE TABLE invoices (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  invoice_number VARCHAR(40) NOT NULL,
  appointment_id INT UNSIGNED NOT NULL,
  patient_name VARCHAR(150) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  discount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  tax DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  status ENUM('pending','paid','refunded') NOT NULL DEFAULT 'pending',
  issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_invoices_number (invoice_number),
  UNIQUE KEY uq_invoices_appointment (appointment_id),
  KEY idx_invoices_status (status),
  CONSTRAINT fk_invoices_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  appointment_id INT UNSIGNED NOT NULL,
  invoice_id INT UNSIGNED NULL,
  amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  method ENUM('cod','card','online','cash','pay_at_lab') NOT NULL DEFAULT 'pay_at_lab',
  status ENUM('pending','paid','refunded') NOT NULL DEFAULT 'pending',
  reference VARCHAR(100) NULL,
  notes VARCHAR(255) NULL,
  paid_at DATETIME NULL,
  recorded_by_user_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payments_appointment (appointment_id),
  KEY idx_payments_appointment (appointment_id),
  KEY idx_payments_invoice (invoice_id),
  KEY idx_payments_status (status),
  KEY idx_payments_created (created_at),
  CONSTRAINT fk_payments_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE CASCADE,
  CONSTRAINT fk_payments_invoice FOREIGN KEY (invoice_id) REFERENCES invoices (id) ON DELETE SET NULL,
  CONSTRAINT fk_payments_user FOREIGN KEY (recorded_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Notifications, contact, FAQs, audit, rate limiting
-- ---------------------------------------------------------------------------
CREATE TABLE notifications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(40) NOT NULL DEFAULT 'general',
  read_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notifications_user (user_id, read_at),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE contact_messages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(20) NULL,
  subject VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('new','read','resolved') NOT NULL DEFAULT 'new',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_contact_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE faqs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  question VARCHAR(255) NOT NULL,
  answer TEXT NOT NULL,
  category VARCHAR(100) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_faqs_status (status),
  KEY idx_faqs_deleted_at (deleted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(60) NULL,
  entity_id VARCHAR(60) NULL,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  metadata JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_user (user_id),
  KEY idx_audit_action (action),
  KEY idx_audit_created (created_at),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE rate_limits (
  rate_key VARCHAR(191) NOT NULL,
  attempts INT UNSIGNED NOT NULL DEFAULT 0,
  window_started_at DATETIME NOT NULL,
  blocked_until DATETIME NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (rate_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- CRM: leads, follow-ups and activity history
-- ---------------------------------------------------------------------------
CREATE TABLE crm_lead_sequences (
  year SMALLINT UNSIGNED NOT NULL,
  last_number INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE crm_leads (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  lead_ref VARCHAR(30) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  mobile VARCHAR(20) NOT NULL DEFAULT '',
  email VARCHAR(190) NULL,
  city VARCHAR(100) NULL,
  source VARCHAR(40) NOT NULL DEFAULT 'other',
  status ENUM('new','contacted','follow_up','qualified','appointment_booked','converted','lost') NOT NULL DEFAULT 'new',
  priority ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
  test_id INT UNSIGNED NULL,
  package_id INT UNSIGNED NULL,
  interest_notes TEXT NULL,
  estimated_value DECIMAL(10,2) NULL,
  assigned_to_user_id INT UNSIGNED NULL,
  patient_id INT UNSIGNED NULL,
  appointment_id INT UNSIGNED NULL,
  contact_message_id INT UNSIGNED NULL,
  next_follow_up_at DATETIME NULL,
  last_contacted_at DATETIME NULL,
  lost_reason VARCHAR(255) NULL,
  converted_at DATETIME NULL,
  created_by_user_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_crm_leads_ref (lead_ref),
  KEY idx_crm_leads_status (status),
  KEY idx_crm_leads_source (source),
  KEY idx_crm_leads_priority (priority),
  KEY idx_crm_leads_assigned (assigned_to_user_id),
  KEY idx_crm_leads_follow_up (next_follow_up_at),
  KEY idx_crm_leads_mobile (mobile),
  KEY idx_crm_leads_email (email),
  KEY idx_crm_leads_created (created_at),
  CONSTRAINT fk_crm_leads_test FOREIGN KEY (test_id) REFERENCES tests (id) ON DELETE SET NULL,
  CONSTRAINT fk_crm_leads_package FOREIGN KEY (package_id) REFERENCES test_packages (id) ON DELETE SET NULL,
  CONSTRAINT fk_crm_leads_assigned FOREIGN KEY (assigned_to_user_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_crm_leads_patient FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE SET NULL,
  CONSTRAINT fk_crm_leads_appointment FOREIGN KEY (appointment_id) REFERENCES appointments (id) ON DELETE SET NULL,
  CONSTRAINT fk_crm_leads_contact_message FOREIGN KEY (contact_message_id) REFERENCES contact_messages (id) ON DELETE SET NULL,
  CONSTRAINT fk_crm_leads_creator FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE crm_activities (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  lead_id BIGINT UNSIGNED NOT NULL,
  type ENUM('call','email','sms','meeting','follow_up','note','status_change') NOT NULL DEFAULT 'note',
  subject VARCHAR(200) NOT NULL,
  notes TEXT NULL,
  due_at DATETIME NULL,
  completed_at DATETIME NULL,
  outcome VARCHAR(200) NULL,
  assigned_to_user_id INT UNSIGNED NULL,
  created_by_user_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_crm_activities_lead (lead_id),
  KEY idx_crm_activities_due (due_at),
  KEY idx_crm_activities_completed (completed_at),
  KEY idx_crm_activities_assigned (assigned_to_user_id),
  KEY idx_crm_activities_type (type),
  KEY idx_crm_activities_deleted_at (deleted_at),
  CONSTRAINT fk_crm_activities_lead FOREIGN KEY (lead_id) REFERENCES crm_leads (id) ON DELETE CASCADE,
  CONSTRAINT fk_crm_activities_assigned FOREIGN KEY (assigned_to_user_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_crm_activities_creator FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
