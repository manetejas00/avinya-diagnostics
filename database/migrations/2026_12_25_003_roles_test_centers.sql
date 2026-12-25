-- Migration: roles (CRM + Test Center), multi-center appointments, center permissions.
-- Apply ONCE to an existing Avinya Diagnostics database (after 001_crm_schema.sql):
--   mysql -u <user> -p avinya_diagnostics < database/migrations/2026_12_25_003_roles_test_centers.sql

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;
SET @demo_hash = '$2y$12$k9BrC9QpDSBdcNXXicwede9XGwmUJ4pz9u/2A19lYrNlphM.JnCTy';

-- ---------------------------------------------------------------------------
-- Roles: rename receptionist -> crm, relabel lab_admin -> Admin, add test_center
-- ---------------------------------------------------------------------------
UPDATE roles SET name = 'crm', label = 'CRM',
  description = 'Manages CRM leads, front-desk bookings, patients, payments and contact enquiries'
WHERE name = 'receptionist';
UPDATE roles SET label = 'CRM' WHERE name = 'crm';
UPDATE roles SET label = 'Admin',
  description = 'Manages all laboratory data, centres, staff, appointments, reports and settings; can view audit logs'
WHERE name = 'lab_admin';
UPDATE roles SET description = 'User account that books test appointments and views own records' WHERE name = 'patient';
INSERT INTO roles (name, label, description)
SELECT 'test_center', 'Test Center', 'Manages appointments assigned to their own test centre only'
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE name = 'test_center');

-- ---------------------------------------------------------------------------
-- Test centers table + fictional demo centers
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS test_centers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  code VARCHAR(30) NOT NULL,
  city VARCHAR(100) NULL,
  address VARCHAR(255) NULL,
  phone VARCHAR(20) NULL,
  email VARCHAR(190) NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_test_centers_code (code),
  KEY idx_test_centers_status (status),
  KEY idx_test_centers_city (city)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO test_centers (id, name, code, city, address, phone, email, status) VALUES
(1, 'Demo Test Center North', 'DTC-N', 'Demo City', 'Fictional demo location - North zone', '9000000301', 'center1@demo.avinya.test', 'active'),
(2, 'Demo Test Center Central', 'DTC-C', 'Demo City', 'Fictional demo location - Central zone', '9000000302', 'center2@demo.avinya.test', 'active'),
(3, 'Demo Test Center South', 'DTC-S', 'Demo City', 'Fictional demo location - South zone', '9000000303', 'center3@demo.avinya.test', 'active');

-- ---------------------------------------------------------------------------
-- Permissions: centers.* + grants for Admin, CRM, Test Center, Super Admin
-- ---------------------------------------------------------------------------
INSERT IGNORE INTO permissions (code, label) VALUES
('centers.view', 'View test centers'),
('centers.manage', 'Manage test centers');

-- Admin (lab_admin): centers + ensure audit/crm/contact
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
  ON p.code IN ('centers.view', 'centers.manage', 'audit.view', 'crm.view', 'crm.manage', 'contact.manage')
WHERE r.name = 'lab_admin';

-- CRM: centers.view, contact.manage, crm permissions
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
  ON p.code IN ('centers.view', 'contact.manage', 'crm.view', 'crm.manage')
WHERE r.name = 'crm';

-- Test Center: appointments for its own centre, catalogue view, patient lookup
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
  ON p.code IN ('appointments.view', 'appointments.create', 'appointments.manage', 'appointments.assign', 'appointments.status', 'appointments.export', 'tests.view', 'patients.view')
WHERE r.name = 'test_center';

-- Super Admin: all permissions
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p WHERE r.name = 'super_admin';

-- Audit logs viewable only by Admin and Super Admin (remove from any other role)
DELETE rp FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
JOIN permissions p ON p.id = rp.permission_id
WHERE p.code = 'audit.view' AND r.name NOT IN ('super_admin', 'lab_admin');

-- Update demo CRM account display names
UPDATE users SET name = 'Demo CRM One' WHERE email = 'reception1@demo.avinya.test';
UPDATE users SET name = 'Demo CRM Two' WHERE email = 'reception2@demo.avinya.test';

-- ---------------------------------------------------------------------------
-- users.test_center_id + demo center administrators
-- ---------------------------------------------------------------------------
ALTER TABLE users
  ADD COLUMN test_center_id INT UNSIGNED NULL AFTER role_id,
  ADD KEY idx_users_test_center (test_center_id),
  ADD CONSTRAINT fk_users_test_center FOREIGN KEY (test_center_id) REFERENCES test_centers (id) ON DELETE SET NULL;

INSERT IGNORE INTO users (role_id, test_center_id, name, email, phone, password_hash, status, is_demo, created_at, updated_at)
SELECT r.id, tc.id, 'Demo Test Center North Admin', 'center1@demo.avinya.test', '9000000301', @demo_hash, 'active', 1, NOW(), NOW()
FROM roles r JOIN test_centers tc ON tc.code = 'DTC-N'
WHERE r.name = 'test_center' AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'center1@demo.avinya.test');

INSERT IGNORE INTO users (role_id, test_center_id, name, email, phone, password_hash, status, is_demo, created_at, updated_at)
SELECT r.id, tc.id, 'Demo Test Center Central Admin', 'center2@demo.avinya.test', '9000000302', @demo_hash, 'active', 1, NOW(), NOW()
FROM roles r JOIN test_centers tc ON tc.code = 'DTC-C'
WHERE r.name = 'test_center' AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'center2@demo.avinya.test');

INSERT IGNORE INTO users (role_id, test_center_id, name, email, phone, password_hash, status, is_demo, created_at, updated_at)
SELECT r.id, tc.id, 'Demo Test Center South Admin', 'center3@demo.avinya.test', '9000000303', @demo_hash, 'active', 1, NOW(), NOW()
FROM roles r JOIN test_centers tc ON tc.code = 'DTC-S'
WHERE r.name = 'test_center' AND NOT EXISTS (SELECT 1 FROM users WHERE email = 'center3@demo.avinya.test');

-- ---------------------------------------------------------------------------
-- appointments.test_center_id: backfill existing rows round-robin, then NOT NULL
-- ---------------------------------------------------------------------------
ALTER TABLE appointments
  ADD COLUMN test_center_id INT UNSIGNED NULL AFTER patient_id,
  ADD KEY idx_appointments_test_center (test_center_id),
  ADD CONSTRAINT fk_appointments_test_center FOREIGN KEY (test_center_id) REFERENCES test_centers (id) ON DELETE RESTRICT;

SET @tc1 = (SELECT id FROM test_centers WHERE code = 'DTC-N' LIMIT 1);
SET @tc2 = (SELECT id FROM test_centers WHERE code = 'DTC-C' LIMIT 1);
SET @tc3 = (SELECT id FROM test_centers WHERE code = 'DTC-S' LIMIT 1);
UPDATE appointments
SET test_center_id = CASE WHEN id % 3 = 0 THEN @tc1 WHEN id % 3 = 1 THEN @tc2 ELSE @tc3 END
WHERE test_center_id IS NULL;

ALTER TABLE appointments MODIFY COLUMN test_center_id INT UNSIGNED NOT NULL;
