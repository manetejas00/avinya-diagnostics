-- 2026_12_26_010_remove_demo_catalogue.sql
-- Removes the legacy seeded demo lab tests from the catalogue so only the real
-- price-list tests remain. Tests are SOFT-DELETED (deleted_at set, status inactive)
-- so existing appointment snapshots, appointment_tests, CRM leads and audit records
-- keep their references. Demo-only packages (no remaining active tests) and the
-- now-empty demo category are deactivated (reversible) so customers never see
-- empty cards. No appointment, report, payment or patient data is touched.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

UPDATE tests
SET deleted_at = NOW(), status = 'inactive', updated_at = NOW()
WHERE deleted_at IS NULL
  AND code IN ('HEM-001', 'BIO-001', 'BIO-002', 'BIO-003', 'BIO-004', 'END-001', 'END-002', 'END-003', 'URN-001', 'SER-001');

UPDATE test_packages p
SET p.status = 'inactive', p.updated_at = NOW()
WHERE p.deleted_at IS NULL
  AND p.status = 'active'
  AND NOT EXISTS (
    SELECT 1
    FROM test_package_items tpi
    JOIN tests t ON t.id = tpi.test_id AND t.deleted_at IS NULL
    WHERE tpi.package_id = p.id
  );

UPDATE test_categories c
SET c.status = 'inactive', c.updated_at = NOW()
WHERE c.deleted_at IS NULL
  AND c.status = 'active'
  AND NOT EXISTS (
    SELECT 1 FROM tests t WHERE t.category_id = c.id AND t.deleted_at IS NULL
  );

INSERT IGNORE INTO schema_migrations (filename) VALUES ('2026_12_26_010_remove_demo_catalogue.sql');
