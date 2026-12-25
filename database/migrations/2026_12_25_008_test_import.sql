-- 2026_12_25_008_test_import.sql
-- Bulk diagnostic test import: optional sample-requirements field on tests and
-- import history table (test_imports). Additive only — no existing data is modified.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE tests
  ADD COLUMN sample_requirements TEXT NULL AFTER sample_type;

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

INSERT IGNORE INTO schema_migrations (filename) VALUES ('2026_12_25_008_test_import.sql');
