-- 2026_12_26_012_soft_delete_remaining_modules.sql
-- Soft delete for the remaining modules: FAQs, time slots, blocked dates,
-- CRM activities and test package items. All delete actions now set deleted_at
-- instead of permanently removing rows, and reads filter deleted_at IS NULL.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE faqs
  ADD COLUMN deleted_at DATETIME NULL AFTER updated_at,
  ADD KEY idx_faqs_deleted_at (deleted_at);

ALTER TABLE time_slots
  ADD COLUMN deleted_at DATETIME NULL AFTER updated_at,
  ADD KEY idx_time_slots_deleted_at (deleted_at);

ALTER TABLE collection_blocked_dates
  ADD COLUMN deleted_at DATETIME NULL AFTER created_at,
  ADD KEY idx_collection_blocked_dates_deleted_at (deleted_at);

ALTER TABLE crm_activities
  ADD COLUMN deleted_at DATETIME NULL AFTER updated_at,
  ADD KEY idx_crm_activities_deleted_at (deleted_at);

ALTER TABLE test_package_items
  ADD COLUMN deleted_at DATETIME NULL AFTER created_at,
  ADD KEY idx_package_items_deleted_at (deleted_at);

INSERT IGNORE INTO schema_migrations (filename) VALUES ('2026_12_26_012_soft_delete_remaining_modules.sql');
