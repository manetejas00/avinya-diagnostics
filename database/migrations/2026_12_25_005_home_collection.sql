-- 2026_12_25_005_home_collection.sql
-- Home sample collection workflow: structured address / contact details, collection fee snapshot,
-- collector on-the-way & arrived statuses, unavailable dates (holidays), sample handover fields
-- and single-laboratory operating hours / report contact settings.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE appointments
  ADD COLUMN contact_name VARCHAR(150) NULL AFTER patient_id,
  ADD COLUMN contact_mobile VARCHAR(20) NULL AFTER contact_name,
  ADD COLUMN alternate_mobile VARCHAR(20) NULL AFTER contact_mobile,
  ADD COLUMN address_flat VARCHAR(100) NULL AFTER collection_address,
  ADD COLUMN address_building VARCHAR(150) NULL AFTER address_flat,
  ADD COLUMN address_street VARCHAR(190) NULL AFTER address_building,
  ADD COLUMN address_area VARCHAR(150) NULL AFTER address_street,
  ADD COLUMN address_city VARCHAR(100) NULL AFTER address_area,
  ADD COLUMN address_state VARCHAR(100) NULL AFTER address_city,
  ADD COLUMN address_pincode CHAR(6) NULL AFTER address_state,
  ADD COLUMN latitude DECIMAL(9,6) NULL AFTER address_pincode,
  ADD COLUMN longitude DECIMAL(9,6) NULL AFTER latitude,
  ADD COLUMN collection_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER total_amount,
  MODIFY COLUMN status ENUM(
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
  ADD KEY idx_appointments_method_date (collection_method, appointment_date);

UPDATE appointments a
JOIN patients p ON p.id = a.patient_id
SET a.contact_name = COALESCE(a.contact_name, p.full_name),
    a.contact_mobile = COALESCE(a.contact_mobile, p.mobile)
WHERE a.contact_name IS NULL OR a.contact_mobile IS NULL;

ALTER TABLE appointment_status_history
  MODIFY COLUMN status ENUM(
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
  ) NOT NULL;

CREATE TABLE collection_blocked_dates (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  blocked_date DATE NOT NULL,
  reason VARCHAR(190) NULL,
  created_by_user_id INT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_collection_blocked_dates_date (blocked_date),
  KEY idx_collection_blocked_dates_user (created_by_user_id),
  CONSTRAINT fk_blocked_dates_user FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE sample_collections
  ADD COLUMN handover_notes TEXT NULL AFTER remarks,
  ADD COLUMN handed_over_at DATETIME NULL AFTER handover_notes,
  ADD COLUMN handed_over_by_user_id INT UNSIGNED NULL AFTER handed_over_at,
  ADD KEY idx_sample_collections_handed_by (handed_over_by_user_id),
  ADD CONSTRAINT fk_sample_collections_handed_by FOREIGN KEY (handed_over_by_user_id) REFERENCES users (id) ON DELETE SET NULL;

INSERT IGNORE INTO laboratory_settings (setting_key, setting_value) VALUES
  ('lab_operating_hours', ''),
  ('report_contact_info', '');

INSERT IGNORE INTO schema_migrations (filename) VALUES ('2026_12_25_005_home_collection.sql');
