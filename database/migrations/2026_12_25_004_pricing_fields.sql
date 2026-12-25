-- 2026_12_25_004_pricing_fields.sql
-- Test pricing management: net / standard amounts, markup, derived profit & margin,
-- customer discount fields, pricing status and pricing permissions.
-- tests.price remains the Selling Amount (final customer price).

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schema_migrations (
  filename VARCHAR(190) NOT NULL,
  applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (filename)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Existing database: record the earlier migrations as already applied.
INSERT IGNORE INTO schema_migrations (filename) VALUES
  ('2026_12_25_001_crm_schema.sql'),
  ('2026_12_25_002_crm_demo_data.sql'),
  ('2026_12_25_003_roles_test_centers.sql');

ALTER TABLE tests
  ADD COLUMN net_amount DECIMAL(10,2) NULL AFTER price,
  ADD COLUMN standard_amount DECIMAL(10,2) NULL AFTER net_amount,
  ADD COLUMN markup_percent DECIMAL(6,2) NOT NULL DEFAULT 50.00 AFTER standard_amount,
  ADD COLUMN profit_amount DECIMAL(10,2) NULL AFTER markup_percent,
  ADD COLUMN profit_margin_percent DECIMAL(6,2) NULL AFTER profit_amount,
  ADD COLUMN discount_amount DECIMAL(10,2) NULL AFTER profit_margin_percent,
  ADD COLUMN discount_percent DECIMAL(6,2) NULL AFTER discount_amount,
  ADD COLUMN pricing_status ENUM('valid','below_minimum_margin','incomplete') NOT NULL DEFAULT 'incomplete' AFTER discount_percent,
  ADD KEY idx_tests_pricing_status (pricing_status);

-- Existing tests have no vendor cost recorded: keep their prices, flag as incomplete.
UPDATE tests SET pricing_status = 'incomplete' WHERE net_amount IS NULL;

ALTER TABLE appointment_tests
  ADD COLUMN standard_amount DECIMAL(10,2) NULL AFTER price,
  ADD COLUMN discount_percent DECIMAL(6,2) NULL AFTER standard_amount;

INSERT IGNORE INTO permissions (code, label) VALUES
  ('pricing.view', 'View test net amount, markup, profit and margin'),
  ('pricing.manage', 'Update test pricing and run bulk markup updates');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code IN ('pricing.view', 'pricing.manage')
WHERE r.name IN ('super_admin', 'lab_admin');

INSERT IGNORE INTO schema_migrations (filename) VALUES ('2026_12_25_004_pricing_fields.sql');
