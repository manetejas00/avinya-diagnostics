-- 2026_12_26_011_catalogue_61_tests.sql
-- Final catalogue: exactly the 61 lab tests supplied by the business.
--   1) Adds the 61st supplied test, CB234 Vitamin B12 (printed row 56 had blank price
--      cells), as an unpublished incomplete draft — no price is invented. Enter the
--      real Net & Standard Amount in Admin → Lab Tests to publish it.
--   2) Every lab test is available for home sample collection.
--   3) Soft-deletes any test that is not part of the supplied 61-test list (history
--      and booking references are preserved; nothing is hard-deleted).

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO tests (category_id, code, name, description, sample_type, preparation_instructions,
  report_turnaround_hours, price, net_amount, standard_amount, markup_percent, profit_amount,
  profit_margin_percent, discount_amount, discount_percent, pricing_status,
  home_collection_available, is_popular, status, created_at, updated_at)
SELECT c.id, 'CB234', 'Vitamin B12', NULL, 'Blood (serum)', NULL, 48, 0.00, NULL, NULL, 50.00,
       NULL, NULL, NULL, NULL, 'incomplete', 1, 0, 'inactive', NOW(), NOW()
FROM test_categories c
WHERE c.slug = 'biochemistry'
  AND NOT EXISTS (SELECT 1 FROM tests t WHERE t.code = 'CB234');

UPDATE tests
SET home_collection_available = 1, updated_at = NOW()
WHERE deleted_at IS NULL
  AND home_collection_available <> 1;

UPDATE tests
SET deleted_at = NOW(), status = 'inactive', updated_at = NOW()
WHERE deleted_at IS NULL
  AND code NOT IN (
    'CB053', 'CB057', 'CB059', 'CB063', 'CB071', 'CB076', 'CB092', 'CB099', 'CB106', 'CB108', 'CB118',
    'CB132', 'CB135', 'CB139', 'CB146', 'CB172', 'CB173', 'CB174', 'CB177', 'CB178', 'CB179', 'CB200',
    'CB207', 'CB234', 'CB235', 'CB371', 'CY005', 'HA012', 'MB004', 'MB009', 'MB011', 'MB013', 'MB014',
    'MI071', 'MI109', 'MI150', 'MI151', 'MI154', 'OS152', 'PATH001404', 'PATH001470', 'PATH001492',
    'PATH001522', 'PATH00477', 'PR038', 'PR048', 'PR056', 'PR115', 'PR121', 'PR130', 'PR131', 'PR144',
    'PR148', 'PR159', 'PR161', 'SG061', 'SG063', 'VDC1544', 'VDC1658', 'VDC1659', 'VDC1660'
  );

INSERT IGNORE INTO schema_migrations (filename) VALUES ('2026_12_26_011_catalogue_61_tests.sql');
