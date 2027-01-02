-- ---------------------------------------------------------------------------
-- Shared Database — Centralized Admin / RBAC (adm_ prefix)
-- Avinya Care Foundation (ngo) + Avinya Diagnostics (diag)
-- MySQL 8.x / InnoDB / utf8mb4. Idempotent: CREATE TABLE IF NOT EXISTS only.
-- Never run DROP TABLE against a populated shared database.
-- ---------------------------------------------------------------------------

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `adm_roles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(50) NOT NULL,
  `site_scope` ENUM('ngo','diag','shared') NOT NULL DEFAULT 'shared',
  `label` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_adm_roles_name` (`name`),
  KEY `idx_adm_roles_scope` (`site_scope`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `adm_permissions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(100) NOT NULL,
  `label` VARCHAR(150) NOT NULL,
  `description` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_adm_permissions_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `adm_role_permissions` (
  `role_id` INT UNSIGNED NOT NULL,
  `permission_id` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`role_id`, `permission_id`),
  KEY `idx_adm_role_permissions_permission` (`permission_id`),
  CONSTRAINT `fk_adm_role_permissions_role` FOREIGN KEY (`role_id`) REFERENCES `adm_roles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_adm_role_permissions_permission` FOREIGN KEY (`permission_id`) REFERENCES `adm_permissions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `adm_users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `site_key` VARCHAR(191) NOT NULL COMMENT 'Site-scoped legacy key: ngo:<id> or diag:<id>; adm:<uuid> for native central accounts',
  `site_scope` ENUM('ngo','diag','shared') NOT NULL,
  `legacy_user_id` VARCHAR(100) NULL COMMENT 'Original user_id / id from the source site',
  `name` VARCHAR(255) NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NULL COMMENT 'Original password hash preserved verbatim',
  `role_id` INT UNSIGNED NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'active',
  `session_token_hash` CHAR(64) NULL COMMENT 'SHA-256 hash of an opaque session token; raw tokens are never stored',
  `session_expires` DATETIME NULL,
  `expires_at` DATETIME NULL COMMENT 'Optional account/invite expiry',
  `must_change_password` TINYINT(1) NOT NULL DEFAULT 0,
  `password_changed_at` DATETIME NULL,
  `last_login` DATETIME NULL,
  `last_login_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_adm_users_site_key` (`site_key`),
  UNIQUE KEY `uq_adm_users_scope_email` (`site_scope`, `email`),
  KEY `idx_adm_users_role` (`role_id`),
  KEY `idx_adm_users_status` (`status`),
  KEY `idx_adm_users_email` (`email`),
  CONSTRAINT `fk_adm_users_role` FOREIGN KEY (`role_id`) REFERENCES `adm_roles` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `adm_sessions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `session_token_hash` CHAR(64) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `revoked_at` DATETIME NULL,
  `last_used_at` DATETIME NULL,
  `ip_address` VARCHAR(45) NULL,
  `user_agent` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_adm_sessions_token_hash` (`session_token_hash`),
  KEY `idx_adm_sessions_user` (`user_id`),
  KEY `idx_adm_sessions_expires` (`expires_at`),
  CONSTRAINT `fk_adm_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `adm_users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `adm_audit_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_user_id` BIGINT UNSIGNED NULL,
  `site_scope` ENUM('ngo','diag','shared') NOT NULL DEFAULT 'shared',
  `action` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(60) NULL,
  `entity_id` VARCHAR(100) NULL,
  `metadata` JSON NULL,
  `ip_address` VARCHAR(45) NULL,
  `user_agent` VARCHAR(255) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_adm_audit_actor` (`actor_user_id`),
  KEY `idx_adm_audit_scope_action` (`site_scope`, `action`),
  KEY `idx_adm_audit_created` (`created_at`),
  CONSTRAINT `fk_adm_audit_actor` FOREIGN KEY (`actor_user_id`) REFERENCES `adm_users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- RBAC seed data (idempotent)
-- ---------------------------------------------------------------------------

INSERT INTO `adm_roles` (`name`, `site_scope`, `label`, `description`) VALUES
  ('super_admin', 'shared', 'Super Admin', 'Full cross-site administrative access to NGO and Diagnostics'),
  ('ngo_admin',   'ngo',    'NGO Admin',   'Administrative access to Avinya Care Foundation data'),
  ('ngo_manager', 'ngo',    'NGO Manager', 'Operational management access to Avinya Care Foundation data'),
  ('diag_admin',  'diag',   'Diagnostics Admin', 'Administrative access to Avinya Diagnostics data'),
  ('diag_staff',  'diag',   'Diagnostics Staff', 'Operational staff access to Avinya Diagnostics data'),
  ('viewer',      'shared', 'Viewer',      'Read-only access according to granted permissions')
ON DUPLICATE KEY UPDATE
  `site_scope` = VALUES(`site_scope`),
  `label` = VALUES(`label`),
  `description` = VALUES(`description`);

INSERT INTO `adm_permissions` (`code`, `label`, `description`) VALUES
  -- NGO namespace
  ('ngo.dashboard.view',       'View NGO dashboard',       NULL),
  ('ngo.forms.view',           'View NGO form submissions', NULL),
  ('ngo.forms.manage',         'Manage NGO form submissions', NULL),
  ('ngo.donations.view',       'View NGO donations',       NULL),
  ('ngo.camp.view',            'View NGO camp registrations', NULL),
  ('ngo.camp.manage',          'Manage NGO camp registrations', NULL),
  ('ngo.doctors.view',         'View NGO doctor catalogue', NULL),
  ('ngo.doctors.manage',       'Manage NGO doctor catalogue', NULL),
  ('ngo.tests.view',           'View NGO diagnostic test catalogue', NULL),
  ('ngo.tests.manage',         'Manage NGO diagnostic test catalogue', NULL),
  ('ngo.gallery.view',         'View NGO gallery',         NULL),
  ('ngo.gallery.manage',       'Manage NGO gallery',       NULL),
  ('ngo.crowdfunding.view',    'View NGO crowdfunding campaigns', NULL),
  ('ngo.crowdfunding.manage',  'Manage NGO crowdfunding campaigns', NULL),
  ('ngo.settings.view',        'View NGO site settings',   NULL),
  ('ngo.settings.manage',      'Manage NGO site settings', NULL),
  ('ngo.users.view',           'View NGO users',           NULL),
  ('ngo.users.manage',         'Manage NGO users',         NULL),
  ('ngo.audit.view',           'View NGO activity logs',   NULL),
  -- Diagnostics namespace
  ('diag.dashboard.view',      'View Diagnostics dashboard', NULL),
  ('diag.appointments.view',   'View Diagnostics appointments', NULL),
  ('diag.appointments.create', 'Create Diagnostics appointments', NULL),
  ('diag.appointments.manage', 'Manage Diagnostics appointments', NULL),
  ('diag.patients.view',       'View Diagnostics patients', NULL),
  ('diag.patients.manage',     'Manage Diagnostics patients', NULL),
  ('diag.catalogue.view',      'View Diagnostics test catalogue', NULL),
  ('diag.catalogue.manage',    'Manage Diagnostics test catalogue', NULL),
  ('diag.packages.view',       'View Diagnostics packages', NULL),
  ('diag.packages.manage',     'Manage Diagnostics packages', NULL),
  ('diag.sample.view',         'View Diagnostics sample collections', NULL),
  ('diag.sample.manage',       'Manage Diagnostics sample collections', NULL),
  ('diag.reports.view',        'View Diagnostics reports',  NULL),
  ('diag.reports.manage',      'Manage Diagnostics reports', NULL),
  ('diag.invoices.view',       'View Diagnostics invoices', NULL),
  ('diag.payments.view',       'View Diagnostics payments', NULL),
  ('diag.crm.view',            'View Diagnostics CRM',     NULL),
  ('diag.crm.manage',          'Manage Diagnostics CRM',   NULL),
  ('diag.contact.view',        'View Diagnostics contact messages', NULL),
  ('diag.settings.view',       'View Diagnostics settings', NULL),
  ('diag.settings.manage',     'Manage Diagnostics settings', NULL),
  ('diag.audit.view',          'View Diagnostics audit logs', NULL),
  -- Central admin namespace
  ('admin.users.view',         'View central admin users', NULL),
  ('admin.users.manage',       'Manage central admin users', NULL),
  ('admin.roles.view',         'View roles and permissions', NULL),
  ('admin.roles.manage',       'Manage roles and permissions', NULL),
  ('admin.sessions.view',      'View active central sessions', NULL),
  ('admin.sessions.revoke',    'Revoke central sessions',   NULL),
  ('admin.audit.view',         'View central admin audit logs', NULL),
  ('admin.shared_db.manage',   'Manage shared database configuration', NULL)
ON DUPLICATE KEY UPDATE
  `label` = VALUES(`label`),
  `description` = VALUES(`description`);

-- super_admin: all permissions
INSERT IGNORE INTO `adm_role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `adm_roles` r CROSS JOIN `adm_permissions` p
WHERE r.`name` = 'super_admin';

-- ngo_admin: all ngo.* permissions + read-only central admin visibility
INSERT IGNORE INTO `adm_role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `adm_roles` r CROSS JOIN `adm_permissions` p
WHERE r.`name` = 'ngo_admin'
  AND (p.`code` LIKE 'ngo.%' OR p.`code` IN ('admin.users.view', 'admin.audit.view'));

-- ngo_manager: operational ngo.* permissions (no user/role/settings management)
INSERT IGNORE INTO `adm_role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `adm_roles` r CROSS JOIN `adm_permissions` p
WHERE r.`name` = 'ngo_manager'
  AND p.`code` IN (
    'ngo.dashboard.view', 'ngo.forms.view', 'ngo.forms.manage',
    'ngo.donations.view', 'ngo.camp.view', 'ngo.camp.manage',
    'ngo.doctors.view', 'ngo.tests.view', 'ngo.gallery.view', 'ngo.gallery.manage',
    'ngo.crowdfunding.view', 'ngo.crowdfunding.manage', 'ngo.settings.view'
  );

-- diag_admin: all diag.* permissions + read-only central admin visibility
INSERT IGNORE INTO `adm_role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `adm_roles` r CROSS JOIN `adm_permissions` p
WHERE r.`name` = 'diag_admin'
  AND (p.`code` LIKE 'diag.%' OR p.`code` IN ('admin.users.view', 'admin.audit.view'));

-- diag_staff: operational diag.* permissions
INSERT IGNORE INTO `adm_role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `adm_roles` r CROSS JOIN `adm_permissions` p
WHERE r.`name` = 'diag_staff'
  AND p.`code` IN (
    'diag.dashboard.view', 'diag.appointments.view', 'diag.appointments.create',
    'diag.appointments.manage', 'diag.patients.view', 'diag.patients.manage',
    'diag.catalogue.view', 'diag.packages.view', 'diag.sample.view', 'diag.sample.manage',
    'diag.reports.view', 'diag.crm.view', 'diag.crm.manage', 'diag.contact.view'
  );

-- viewer: read-only dashboard views across both sites
INSERT IGNORE INTO `adm_role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id` FROM `adm_roles` r CROSS JOIN `adm_permissions` p
WHERE r.`name` = 'viewer'
  AND p.`code` IN ('ngo.dashboard.view', 'diag.dashboard.view', 'admin.users.view');
