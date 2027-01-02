-- ---------------------------------------------------------------------------
-- Shared Database — Avinya Care Foundation (acf_ prefix)
-- Derived from api/db.php auto-migration schema, api/camp-store.php,
-- api/camp-admin.php, api/google-volunteer-sync.php and api/admin-data.php.
-- Includes additive columns applied by api/db.php at runtime.
-- MySQL 8.x / InnoDB / utf8mb4. No DROP statements.
-- ---------------------------------------------------------------------------

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `acf_form_submissions` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `submission_id` VARCHAR(100) UNIQUE NOT NULL,
  `form_type` VARCHAR(50) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `amount` DECIMAL(10,2) DEFAULT 0.00,
  `frequency` VARCHAR(50) DEFAULT 'one-time',
  `pan` VARCHAR(50) DEFAULT NULL,
  `transaction_id` VARCHAR(100) DEFAULT NULL,
  `organization` VARCHAR(255) DEFAULT NULL,
  `category` VARCHAR(100) DEFAULT NULL,
  `interest` VARCHAR(255) DEFAULT NULL,
  `message` TEXT DEFAULT NULL,
  `payment_status` VARCHAR(50) DEFAULT 'PENDING',
  `is_anonymous` TINYINT(1) DEFAULT 0,
  `user_email_sent` TINYINT(1) DEFAULT 0,
  `admin_email_sent` TINYINT(1) DEFAULT 0,
  `delivery_status` VARCHAR(50) DEFAULT 'UNKNOWN',
  `raw_payload` JSON DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_form_type` (`form_type`),
  INDEX `idx_email` (`email`),
  INDEX `idx_submission_id` (`submission_id`),
  INDEX `idx_donation_status_created` (`form_type`, `payment_status`, `created_at`),
  INDEX `idx_donation_campaign` (`category`),
  UNIQUE KEY `uq_transaction_id` (`transaction_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_coming_soon_feedbacks` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `submission_id` VARCHAR(100) UNIQUE NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `phone` VARCHAR(50) NOT NULL,
  `message` TEXT NOT NULL,
  `user_email_sent` TINYINT(1) DEFAULT 0,
  `admin_email_sent` TINYINT(1) DEFAULT 0,
  `delivery_status` VARCHAR(50) DEFAULT 'UNKNOWN',
  `raw_payload` JSON DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_coming_soon_email` (`email`),
  INDEX `idx_coming_soon_sub_id` (`submission_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_doctor_bookings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `booking_id` VARCHAR(100) UNIQUE NOT NULL,
  `doctor_id` VARCHAR(100) NOT NULL,
  `doctor_name` VARCHAR(255) DEFAULT NULL,
  `doctor_speciality` VARCHAR(255) DEFAULT NULL,
  `doctor_hospital` VARCHAR(255) DEFAULT NULL,
  `patient_name` VARCHAR(255) NOT NULL,
  `patient_email` VARCHAR(255) NOT NULL,
  `patient_phone` VARCHAR(50) NOT NULL,
  `patient_age` INT DEFAULT 0,
  `patient_gender` VARCHAR(50) DEFAULT 'Unspecified',
  `consultation_type` VARCHAR(50) DEFAULT 'in-clinic',
  `booking_date` DATE NOT NULL,
  `booking_time` VARCHAR(50) NOT NULL,
  `reason` TEXT DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `status` VARCHAR(50) DEFAULT 'pending',
  `email_sent` TINYINT(1) DEFAULT 0,
  `whatsapp_sent` TINYINT(1) DEFAULT 0,
  `raw_payload` JSON DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_doctor_slot` (`doctor_id`, `booking_date`, `booking_time`),
  INDEX `idx_patient_email` (`patient_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_diagnostic_bookings` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `booking_id` VARCHAR(100) UNIQUE NOT NULL,
  `test_id` VARCHAR(100) NOT NULL,
  `provider_id` VARCHAR(100) DEFAULT 'provider-1',
  `test_name` VARCHAR(255) NOT NULL,
  `price` DECIMAL(10,2) DEFAULT 0.00,
  `collection_method` VARCHAR(100) DEFAULT 'home_collection',
  `patient_name` VARCHAR(255) NOT NULL,
  `patient_email` VARCHAR(255) NOT NULL,
  `patient_phone` VARCHAR(50) NOT NULL,
  `patient_age` INT DEFAULT 0,
  `patient_gender` VARCHAR(50) DEFAULT 'Unspecified',
  `home_address` TEXT DEFAULT NULL,
  `pincode` VARCHAR(20) DEFAULT NULL,
  `city` VARCHAR(100) DEFAULT 'Mumbai',
  `booking_date` DATE NOT NULL,
  `time_slot` VARCHAR(100) NOT NULL,
  `status` VARCHAR(50) DEFAULT 'pending',
  `email_sent` TINYINT(1) DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_test_id` (`test_id`),
  INDEX `idx_diag_email` (`patient_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_email_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `reference_id` VARCHAR(100) NOT NULL,
  `form_or_booking_type` VARCHAR(100) NOT NULL,
  `recipient_role` VARCHAR(50) NOT NULL,
  `recipient_email` VARCHAR(255) NOT NULL,
  `subject` VARCHAR(255) DEFAULT NULL,
  `smtp_status` VARCHAR(50) NOT NULL,
  `delivery_method` VARCHAR(100) DEFAULT 'HOSTINGER_SSL_SMTP_465',
  `error_message` TEXT DEFAULT NULL,
  `dispatched_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_ref_id` (`reference_id`),
  INDEX `idx_recip_email` (`recipient_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_activity_logs` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `log_id` VARCHAR(100) UNIQUE NOT NULL,
  `event_type` VARCHAR(100) NOT NULL,
  `actor_type` VARCHAR(50) NOT NULL DEFAULT 'user',
  `actor_identifier` VARCHAR(255) DEFAULT NULL,
  `action` VARCHAR(255) NOT NULL,
  `details` TEXT DEFAULT NULL,
  `ip_address` VARCHAR(100) DEFAULT NULL,
  `user_agent` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_event_type` (`event_type`),
  INDEX `idx_actor_type` (`actor_type`),
  INDEX `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_doctors` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `doctor_id` VARCHAR(100) UNIQUE NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `speciality_id` VARCHAR(100) DEFAULT NULL,
  `speciality_name` VARCHAR(255) DEFAULT NULL,
  `qualification` VARCHAR(255) DEFAULT NULL,
  `experience_years` INT DEFAULT 0,
  `hospital_id` VARCHAR(100) DEFAULT NULL,
  `hospital_name` VARCHAR(255) DEFAULT NULL,
  `location` VARCHAR(100) DEFAULT 'Mumbai',
  `consultation_fee` DECIMAL(10,2) DEFAULT 0.00,
  `fee_display` VARCHAR(255) DEFAULT NULL,
  `consultation_types` TEXT DEFAULT NULL,
  `rating` DECIMAL(3,2) DEFAULT 4.90,
  `reviews_count` INT DEFAULT 0,
  `badge` VARCHAR(255) DEFAULT NULL,
  `avatar` TEXT DEFAULT NULL,
  `about` TEXT DEFAULT NULL,
  `areas_of_expertise` TEXT DEFAULT NULL,
  `languages` TEXT DEFAULT NULL,
  `schedule` TEXT DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_doc_id` (`doctor_id`),
  INDEX `idx_spec` (`speciality_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_diagnostic_tests` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `test_id` VARCHAR(100) UNIQUE NOT NULL,
  `provider_id` VARCHAR(100) DEFAULT 'provider-1',
  `name` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) DEFAULT 'Cancer Screening',
  `tagline` VARCHAR(255) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `price` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `original_price` DECIMAL(10,2) DEFAULT 0.00,
  `b2b_price` DECIMAL(10,2) DEFAULT 0.00,
  `avinya_subsidy` VARCHAR(255) DEFAULT NULL,
  `tests_included` TEXT DEFAULT NULL,
  `preparation` TEXT DEFAULT NULL,
  `report_turnaround` VARCHAR(100) DEFAULT NULL,
  `sample_type` VARCHAR(100) DEFAULT 'Blood / Serum Sample',
  `icon` VARCHAR(255) DEFAULT '🧪',
  `home_collection` TINYINT(1) DEFAULT 1,
  `centre_visit` TINYINT(1) DEFAULT 1,
  `is_priority` TINYINT(1) DEFAULT 0,
  `badge` VARCHAR(255) DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_t_id` (`test_id`),
  INDEX `idx_cat` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_diagnostic_providers` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `provider_id` VARCHAR(100) UNIQUE NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) UNIQUE NOT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `city` VARCHAR(100) DEFAULT 'Mumbai',
  `address` TEXT DEFAULT NULL,
  `is_active` TINYINT(1) DEFAULT 1,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_provider_id` (`provider_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `user_id` VARCHAR(100) UNIQUE NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) UNIQUE NOT NULL,
  `phone` VARCHAR(50) DEFAULT NULL,
  `avatar` TEXT DEFAULT NULL,
  `password_hash` VARCHAR(255) DEFAULT NULL,
  `role` VARCHAR(50) NOT NULL DEFAULT 'admin',
  `doctor_id` VARCHAR(100) DEFAULT NULL,
  `provider_id` VARCHAR(100) DEFAULT NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'active',
  `must_change_password` TINYINT(1) DEFAULT 1,
  `password_changed_at` DATETIME DEFAULT NULL,
  `session_token` VARCHAR(255) DEFAULT NULL,
  `session_expires` DATETIME DEFAULT NULL,
  `last_login` DATETIME DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_user_email` (`email`),
  INDEX `idx_user_role` (`role`),
  INDEX `idx_user_doc` (`doctor_id`),
  INDEX `idx_user_prov` (`provider_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_password_resets` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `email` VARCHAR(191) NOT NULL,
  `token` VARCHAR(255) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `used` TINYINT(1) DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_reset_email` (`email`),
  INDEX `idx_reset_token` (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_galleries` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `gallery_id` VARCHAR(100) UNIQUE NOT NULL,
  `title` VARCHAR(255) DEFAULT NULL,
  `slug` VARCHAR(255) DEFAULT NULL,
  `short_description` VARCHAR(500) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `image` TEXT NOT NULL,
  `video` TEXT DEFAULT NULL,
  `media_type` VARCHAR(20) NOT NULL DEFAULT 'image',
  `alt_text` VARCHAR(255) DEFAULT NULL,
  `category` VARCHAR(100) DEFAULT NULL,
  `event_date` VARCHAR(100) DEFAULT NULL,
  `location` VARCHAR(255) DEFAULT NULL,
  `photographer` VARCHAR(255) DEFAULT NULL,
  `created_by` VARCHAR(255) DEFAULT 'Admin User',
  `updated_by` VARCHAR(255) DEFAULT 'Admin User',
  `external_link` VARCHAR(500) DEFAULT NULL,
  `has_details` TINYINT(1) DEFAULT 0,
  `image_only` TINYINT(1) DEFAULT 0,
  `is_featured` TINYINT(1) DEFAULT 0,
  `is_published` TINYINT(1) DEFAULT 1,
  `sort_order` INT DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` DATETIME DEFAULT NULL,
  INDEX `idx_gal_id` (`gallery_id`),
  INDEX `idx_gal_cat` (`category`),
  INDEX `idx_gal_pub` (`is_published`),
  INDEX `idx_gal_sort` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_site_settings` (
  `setting_key` VARCHAR(100) PRIMARY KEY,
  `setting_value` TEXT DEFAULT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_crowdfunding_campaigns` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `campaign_id` VARCHAR(100) UNIQUE NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) DEFAULT NULL,
  `category` VARCHAR(100) NOT NULL DEFAULT 'infrastructure',
  `category_label` VARCHAR(100) DEFAULT NULL,
  `tag_label` VARCHAR(100) DEFAULT NULL,
  `location` VARCHAR(255) NOT NULL DEFAULT 'Virar, Vasai-Virar',
  `hospital_name` VARCHAR(255) DEFAULT NULL,
  `goal_amount` DECIMAL(12, 2) NOT NULL DEFAULT 500000.00,
  `raised_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  `donor_count` INT NOT NULL DEFAULT 0,
  `target_timeline` VARCHAR(100) DEFAULT 'Target: Next 30 Days',
  `description` TEXT DEFAULT NULL,
  `image` TEXT DEFAULT NULL,
  `alt_text` VARCHAR(255) DEFAULT NULL,
  `whatsapp_text` TEXT DEFAULT NULL,
  `donation_category` VARCHAR(100) DEFAULT NULL,
  `is_spotlight` TINYINT(1) DEFAULT 0,
  `is_tax_exempt` TINYINT(1) DEFAULT 1,
  `is_published` TINYINT(1) DEFAULT 1,
  `sort_order` INT DEFAULT 0,
  `created_by` VARCHAR(255) DEFAULT 'Super Admin',
  `updated_by` VARCHAR(255) DEFAULT 'Super Admin',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` DATETIME DEFAULT NULL,
  INDEX `idx_cf_id` (`campaign_id`),
  INDEX `idx_cf_cat` (`category`),
  INDEX `idx_cf_spotlight` (`is_spotlight`),
  INDEX `idx_cf_pub` (`is_published`),
  INDEX `idx_cf_sort` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Runtime-created camp registration and mail throttle tables
CREATE TABLE IF NOT EXISTS `acf_camp_registrations` (
  `id` VARCHAR(60) PRIMARY KEY,
  `camp_id` VARCHAR(50) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `answers_json` LONGTEXT NOT NULL,
  `email_status` VARCHAR(20) NOT NULL,
  `created_at` VARCHAR(30) NOT NULL,
  UNIQUE KEY `camp_person` (`camp_id`, `phone`, `name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_camp_mail_attempts` (
  `registration_id` VARCHAR(60) PRIMARY KEY,
  `attempted_at` BIGINT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_google_form_config` (
  `form_id` VARCHAR(256) PRIMARY KEY,
  `form_type` VARCHAR(64) NOT NULL,
  `label` VARCHAR(255) DEFAULT '',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `acf_google_form_sync_receipts` (
  `response_key` CHAR(64) PRIMARY KEY,
  `submission_id` VARCHAR(100) NOT NULL,
  `received_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
