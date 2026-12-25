<?php

declare(strict_types=1);

/**
 * Removes demo / seeded business records from the database while keeping:
 *   - all login information: users, roles, permissions, role_permissions, auth_tokens
 *   - collector staff profiles linked to active collector logins (collection_staff where deleted_at IS NULL)
 *   - the real user's patient profile (patients linked to users with is_demo = 0 and not deleted)
 *   - the real test catalogue (non-deleted tests & their categories), settings, time slots,
 *     sequence counters and schema_migrations
 *
 * Usage:
 *   php backend/scripts/purge_demo_records.php            # dry run — prints what would be removed
 *   php backend/scripts/purge_demo_records.php --apply    # performs the cleanup in one transaction
 *
 * Always take a verified database backup first (mysqldump ... | gzip).
 */

require __DIR__ . '/../config/bootstrap.php';

$apply = in_array('--apply', $argv ?? [], true);
$dbName = (string) config('db.name', '');

// Child → parent order so foreign keys never block the deletes.
$tablesToEmpty = [
    'sample_tracking',
    'patient_family_members',
    'report_files',
    'payments',
    'invoices',
    'reports',
    'laboratory_samples',
    'sample_collections',
    'appointment_status_history',
    'appointment_tests',
    'crm_activities',
    'crm_leads',
    'appointments',
    'notifications',
    'contact_messages',
    'faqs',
    'test_package_items',
    'test_packages',
    'audit_logs',
    'rate_limits',
];

$demoTestCodes = [
    'HEM-001', 'BIO-001', 'BIO-002', 'BIO-003', 'BIO-004',
    'END-001', 'END-002', 'END-003', 'URN-001', 'SER-001',
];

function countRows(string $sql, array $params = []): int
{
    $row = Database::fetchOne($sql, $params);
    if ($row === null) {
        return 0;
    }
    $first = array_values($row)[0] ?? 0;
    return (int) $first;
}

echo "Demo data cleanup — database: {$dbName} — mode: " . ($apply ? 'APPLY' : 'DRY RUN') . "\n";
echo str_repeat('=', 64) . "\n";

$placeholders = implode(',', array_fill(0, count($demoTestCodes), '?'));
$planned = [];
foreach ($tablesToEmpty as $table) {
    $planned[$table] = countRows("SELECT COUNT(*) FROM `{$table}`");
}
$planned['tests (demo soft-deleted)'] = countRows(
    "SELECT COUNT(*) FROM tests WHERE deleted_at IS NOT NULL AND code IN ({$placeholders})",
    $demoTestCodes
);
$planned['test_categories (empty/demo)'] = countRows(
    'SELECT COUNT(*) FROM test_categories c WHERE c.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM tests t WHERE t.category_id = c.id AND t.deleted_at IS NULL)'
);
$planned['collection_staff (soft-deleted)'] = countRows('SELECT COUNT(*) FROM collection_staff WHERE deleted_at IS NOT NULL');
$planned['patients (demo / QA without real login)'] = countRows(
    'SELECT COUNT(*) FROM patients WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM users WHERE is_demo = 0 AND deleted_at IS NULL)'
);
$planned['laboratory_settings.report_note (demo text)'] = countRows(
    "SELECT COUNT(*) FROM laboratory_settings WHERE setting_key = 'report_note' AND setting_value LIKE '%Demo report%'"
);

// Snapshot of records that must be preserved.
$preserve = [
    'users' => countRows('SELECT COUNT(*) FROM users'),
    'roles' => countRows('SELECT COUNT(*) FROM roles'),
    'permissions' => countRows('SELECT COUNT(*) FROM permissions'),
    'role_permissions' => countRows('SELECT COUNT(*) FROM role_permissions'),
    'auth_tokens' => countRows('SELECT COUNT(*) FROM auth_tokens'),
    'time_slots' => countRows('SELECT COUNT(*) FROM time_slots WHERE deleted_at IS NULL'),
    'tests (kept)' => countRows('SELECT COUNT(*) FROM tests WHERE deleted_at IS NULL'),
    'test_categories (kept)' => countRows('SELECT COUNT(*) FROM test_categories c WHERE c.deleted_at IS NULL AND EXISTS (SELECT 1 FROM tests t WHERE t.category_id = c.id AND t.deleted_at IS NULL)'),
    'patients (kept)' => countRows('SELECT COUNT(*) FROM patients WHERE deleted_at IS NULL AND user_id IN (SELECT id FROM users WHERE is_demo = 0 AND deleted_at IS NULL)'),
    'collection_staff (kept)' => countRows('SELECT COUNT(*) FROM collection_staff WHERE deleted_at IS NULL'),
    'laboratory_settings' => countRows('SELECT COUNT(*) FROM laboratory_settings'),
    'appointment_sequences' => countRows('SELECT COUNT(*) FROM appointment_sequences'),
    'crm_lead_sequences' => countRows('SELECT COUNT(*) FROM crm_lead_sequences'),
    'schema_migrations' => countRows('SELECT COUNT(*) FROM schema_migrations'),
];

echo "\nWill REMOVE (demo / seeded business records):\n";
foreach ($planned as $label => $count) {
    printf("  %-48s %d\n", $label, $count);
}
echo "\nWill KEEP:\n";
foreach ($preserve as $label => $count) {
    printf("  %-48s %d\n", $label, $count);
}

if (!$apply) {
    echo "\nDry run only — nothing was changed. Re-run with --apply after taking a backup.\n";
    exit(0);
}

$removed = [];
$reportFiles = Database::fetchAll('SELECT file_name FROM report_files');

Database::transaction(function () use (
    $tablesToEmpty, $demoTestCodes, $placeholders, $preserve, &$removed
): void {
    foreach ($tablesToEmpty as $table) {
        $removed[$table] = Database::execute("DELETE FROM `{$table}`");
    }
    $removed['tests (demo soft-deleted)'] = Database::execute(
        "DELETE FROM tests WHERE deleted_at IS NOT NULL AND code IN ({$placeholders})",
        $demoTestCodes
    );
    $removed['test_categories (empty/demo)'] = Database::execute(
        'DELETE FROM test_categories c WHERE c.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM tests t WHERE t.category_id = c.id AND t.deleted_at IS NULL)'
    );
    $removed['collection_staff (soft-deleted)'] = Database::execute('DELETE FROM collection_staff WHERE deleted_at IS NOT NULL');
    $removed['patients (demo / QA without real login)'] = Database::execute(
        'DELETE FROM patients WHERE user_id IS NULL OR user_id NOT IN (SELECT id FROM users WHERE is_demo = 0 AND deleted_at IS NULL)'
    );
    $removed['laboratory_settings.report_note (demo text)'] = Database::execute(
        "UPDATE laboratory_settings SET setting_value = '' WHERE setting_key = 'report_note' AND setting_value LIKE '%Demo report%'"
    );

    // Safety checks inside the transaction — rollback if anything that must stay was touched.
    $checks = [
        'users' => 'SELECT COUNT(*) FROM users',
        'roles' => 'SELECT COUNT(*) FROM roles',
        'permissions' => 'SELECT COUNT(*) FROM permissions',
        'role_permissions' => 'SELECT COUNT(*) FROM role_permissions',
        'auth_tokens' => 'SELECT COUNT(*) FROM auth_tokens',
        'time_slots' => 'SELECT COUNT(*) FROM time_slots WHERE deleted_at IS NULL',
        'tests (kept)' => 'SELECT COUNT(*) FROM tests WHERE deleted_at IS NULL',
        'test_categories (kept)' => 'SELECT COUNT(*) FROM test_categories c WHERE c.deleted_at IS NULL AND EXISTS (SELECT 1 FROM tests t WHERE t.category_id = c.id AND t.deleted_at IS NULL)',
        'patients (kept)' => 'SELECT COUNT(*) FROM patients WHERE deleted_at IS NULL AND user_id IN (SELECT id FROM users WHERE is_demo = 0 AND deleted_at IS NULL)',
        'collection_staff (kept)' => 'SELECT COUNT(*) FROM collection_staff WHERE deleted_at IS NULL',
        'laboratory_settings' => 'SELECT COUNT(*) FROM laboratory_settings',
        'appointment_sequences' => 'SELECT COUNT(*) FROM appointment_sequences',
        'crm_lead_sequences' => 'SELECT COUNT(*) FROM crm_lead_sequences',
        'schema_migrations' => 'SELECT COUNT(*) FROM schema_migrations',
    ];
    foreach ($checks as $label => $sql) {
        $after = countRows($sql);
        if ($after !== $preserve[$label]) {
            throw new RuntimeException("Safety check failed for {$label}: expected {$preserve[$label]}, found {$after}");
        }
    }
    foreach ($tablesToEmpty as $table) {
        if (countRows("SELECT COUNT(*) FROM `{$table}`") !== 0) {
            throw new RuntimeException("Table {$table} is not empty after cleanup.");
        }
    }
});

// Remove demo report PDFs from storage (only files referenced by removed report_files + demo-report-*.pdf).
$reportsDir = (string) config('storage.reports', '');
$removedFiles = 0;
if ($reportsDir !== '' && is_dir($reportsDir)) {
    $names = [];
    foreach ($reportFiles as $row) {
        $name = basename((string) ($row['file_name'] ?? ''));
        if ($name !== '') {
            $names[$name] = true;
        }
    }
    foreach (scandir($reportsDir) ?: [] as $file) {
        if ($file === '.' || $file === '..' || $file === '.gitkeep') {
            continue;
        }
        $name = basename($file);
        if (isset($names[$name]) || preg_match('/^demo-report-\d+\.pdf$/', $name)) {
            if (@unlink($reportsDir . '/' . $name)) {
                $removedFiles++;
            }
        }
    }
}

echo "\nRemoved rows:\n";
foreach ($removed as $label => $count) {
    printf("  %-48s %d\n", $label, $count);
}
echo "  " . str_pad('report PDF files removed from storage', 48) . " {$removedFiles}\n";
echo "\nCleanup complete. Logins, real test catalogue, settings and time slots were preserved.\n";
