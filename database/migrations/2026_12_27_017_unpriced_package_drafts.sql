-- Allow internal package drafts to omit public pricing/turnaround.
-- Apply manually once only after review; this migration is not run by app startup.
-- Check schema_migrations before any retry because DDL may auto-commit.
-- If any candidate test code is missing/inactive, package creation and the
-- migration-ledger insert are skipped; verify the preflight codes first.
-- Existing package values are preserved; new packages still default to active
-- for backwards compatibility, so new draft creators must explicitly choose draft.
ALTER TABLE test_packages
  MODIFY COLUMN price DECIMAL(10,2) NULL DEFAULT NULL,
  MODIFY COLUMN report_turnaround_hours INT UNSIGNED NULL DEFAULT NULL,
  MODIFY COLUMN status ENUM('draft','active','inactive') NOT NULL DEFAULT 'active';

-- Internal review draft assembled from catalogue codes. It is deliberately
-- unpriced, has no turnaround promise, and is hidden from public queries because
-- its status is draft. Do not activate until clinical and operational approval.
INSERT INTO test_packages
  (name, slug, description, price, report_turnaround_hours, home_collection_available, is_popular, status)
SELECT
  'Draft test bundle — clinician review required',
  'cancer-focused-comprehensive-review-draft',
  'INTERNAL DRAFT ONLY — not a clinically validated cancer screening or diagnostic package, not for public display or booking. Candidate tests are drawn from the current catalogue and require qualified-clinician review of exact selection, intended use, eligibility, overlapping alternatives, preparation, collection workflow and follow-up before activation. No package price or turnaround has been set.',
  NULL, NULL, 0, 0, 'draft'
WHERE NOT EXISTS (
  SELECT 1 FROM test_packages WHERE slug = 'cancer-focused-comprehensive-review-draft'
)
AND (
  SELECT COUNT(DISTINCT code) FROM tests
  WHERE code IN ('PR161','CB071','CB106','PR038','PR131','PR130','CB118','PR148','CB092','CB371','CB235')
    AND status = 'active' AND deleted_at IS NULL
) = 11;

-- Candidate cancer-related entries plus broad health tests from the existing
-- catalogue. These are review candidates, not a clinician-approved protocol.
INSERT IGNORE INTO test_package_items (package_id, test_id, created_at)
SELECT p.id, t.id, NOW()
FROM test_packages p
JOIN tests t ON t.code IN (
  'PR161', -- Cervical Cancer Screen Panel
  'CB071', -- CA 125
  'CB106', -- PSA Free & Total
  'PR038', -- Kidney Function Test
  'PR131', -- Liver Function Test
  'PR130', -- Lipid Profile
  'CB118', -- HbA1c
  'PR148', -- Total TFT
  'CB092', -- CRP
  'CB371', -- Ferritin
  'CB235'  -- Vitamin D
)
WHERE p.slug = 'cancer-focused-comprehensive-review-draft'
  AND t.status = 'active'
  AND t.deleted_at IS NULL;

-- Expected count is 11 when all draft candidate codes exist as active tests.
SELECT p.slug, COUNT(tpi.id) AS candidate_test_count
FROM test_packages p
LEFT JOIN test_package_items tpi ON tpi.package_id = p.id AND tpi.deleted_at IS NULL
WHERE p.slug = 'cancer-focused-comprehensive-review-draft'
GROUP BY p.id, p.slug;

INSERT IGNORE INTO schema_migrations (filename)
SELECT '2026_12_27_017_unpriced_package_drafts.sql'
WHERE EXISTS (
  SELECT 1
  FROM test_packages p
  JOIN test_package_items tpi ON tpi.package_id = p.id AND tpi.deleted_at IS NULL
  JOIN tests t ON t.id = tpi.test_id AND t.status = 'active' AND t.deleted_at IS NULL
  WHERE p.slug = 'cancer-focused-comprehensive-review-draft'
  GROUP BY p.id
  HAVING COUNT(DISTINCT t.code) = 11
);
