-- 2026_12_25_006_single_lab_removal.sql
-- Avinya Diagnostics operates ONE laboratory. Retire the multi-centre layer:
-- test_centers table, users.test_center_id, appointments.test_center_id,
-- the test_center role and the centres.view / centres.manage permissions.
-- A copy of the test_centers rows is committed at
-- database/archive/2026-12-25_test_centers_backup.sql before this migration runs.

SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 1. Inert role for former test-center accounts (kept for history, no permissions).
INSERT IGNORE INTO roles (name, label, description)
VALUES ('disabled', 'Disabled', 'Inactive account retained for records; cannot sign in and has no permissions.');

SET @disabled_role_id = (SELECT id FROM roles WHERE name = 'disabled');

-- 2. Neutralise every test_center account: deactivate, soft-delete, move to the inert role.
UPDATE users u
JOIN roles r ON r.id = u.role_id
SET u.role_id = @disabled_role_id,
    u.status = 'inactive',
    u.deleted_at = COALESCE(u.deleted_at, NOW())
WHERE r.name = 'test_center';

-- 3. Revoke all tokens of inactive accounts.
UPDATE auth_tokens t
JOIN users u ON u.id = t.user_id
SET t.revoked_at = NOW()
WHERE t.revoked_at IS NULL AND u.status = 'inactive';

-- 4. Remove centre permissions and the test_center role.
DELETE rp FROM role_permissions rp
JOIN permissions p ON p.id = rp.permission_id
WHERE p.code IN ('centers.view', 'centers.manage');

DELETE FROM permissions WHERE code IN ('centers.view', 'centers.manage');

DELETE rp FROM role_permissions rp
JOIN roles r ON r.id = rp.role_id
WHERE r.name = 'test_center';

DELETE FROM roles WHERE name = 'test_center';

-- 5. Drop centre relationships.
ALTER TABLE appointments DROP FOREIGN KEY fk_appointments_test_center;
ALTER TABLE appointments DROP KEY idx_appointments_test_center, DROP COLUMN test_center_id;

ALTER TABLE users DROP FOREIGN KEY fk_users_test_center;
ALTER TABLE users DROP KEY idx_users_test_center, DROP COLUMN test_center_id;

DROP TABLE test_centers;

INSERT IGNORE INTO schema_migrations (filename) VALUES ('2026_12_25_006_single_lab_removal.sql');
