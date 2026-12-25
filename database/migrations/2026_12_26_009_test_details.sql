-- 2026_12_26_009_test_details.sql
-- Adds patient-facing explanation fields for every test:
--   what_it_does   — what the test measures / checks
--   why_it_is_done — why the test is ordered / what it helps evaluate
--   how_it_is_done — how the sample is analysed / method notes
-- Additive only — existing data is not modified.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE tests
  ADD COLUMN what_it_does TEXT NULL AFTER description,
  ADD COLUMN why_it_is_done TEXT NULL AFTER what_it_does,
  ADD COLUMN how_it_is_done TEXT NULL AFTER why_it_is_done;

INSERT IGNORE INTO schema_migrations (filename) VALUES ('2026_12_26_009_test_details.sql');
