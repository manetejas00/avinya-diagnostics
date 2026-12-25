-- Migration: CRM schema + permissions (idempotent)
-- Apply to an existing Avinya Diagnostics database:
--   mysql -u <user> -p avinya_diagnostics < database/migrations/2026_12_25_001_crm_schema.sql

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crm_lead_sequences (
  year SMALLINT UNSIGNED NOT NULL,
  last_number INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crm_leads (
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

CREATE TABLE IF NOT EXISTS crm_activities (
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
  PRIMARY KEY (id),
  KEY idx_crm_activities_lead (lead_id),
  KEY idx_crm_activities_due (due_at),
  KEY idx_crm_activities_completed (completed_at),
  KEY idx_crm_activities_assigned (assigned_to_user_id),
  KEY idx_crm_activities_type (type),
  CONSTRAINT fk_crm_activities_lead FOREIGN KEY (lead_id) REFERENCES crm_leads (id) ON DELETE CASCADE,
  CONSTRAINT fk_crm_activities_assigned FOREIGN KEY (assigned_to_user_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_crm_activities_creator FOREIGN KEY (created_by_user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Permissions
INSERT IGNORE INTO permissions (code, label) VALUES
('crm.view', 'View CRM leads and activities'),
('crm.manage', 'Manage CRM leads, activities and conversions');

-- Grant CRM permissions to Super Admin, Laboratory Admin and Receptionist
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code IN ('crm.view', 'crm.manage')
WHERE r.name IN ('super_admin', 'lab_admin', 'receptionist');
