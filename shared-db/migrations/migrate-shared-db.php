<?php
/**
 * Avinya Shared Database — Idempotent schema + data migration CLI.
 *
 * One shared MySQL database per environment with prefixes:
 *   adm_  centralized admin / RBAC
 *   acf_  Avinya Care Foundation (NGO)
 *   avd_  Avinya Diagnostics
 *
 * Safety contract:
 *   - Never issues DROP TABLE, TRUNCATE, DELETE, UPDATE on source tables, or ALTER TABLE.
 *   - Source rows/tables are read-only. All writes target adm_/acf_/avd_ tables only.
 *   - Unknown/mismatched source schemas are handled via explicit SHOW COLUMNS intersection.
 *   - Duplicate keys are skipped with a no-op ON DUPLICATE KEY UPDATE so existing
 *     target rows always win (no data loss, repeatable runs).
 *
 * Usage:
 *   php shared-db/migrations/migrate-shared-db.php [--dry-run] [--verify-only]
 *       [--source-site=both|ngo|diag] [--source-db=DB_NAME]
 *       [--ngo-users-source=TABLE] [--diag-users-source=TABLE] [--help]
 *
 * Environment:
 *   SHARED_DB_HOST, SHARED_DB_PORT, SHARED_DB_NAME, SHARED_DB_USER, SHARED_DB_PASS
 *   Optional: SHARED_DB_SOURCE_NAME (source database when different from target,
 *             on the same MySQL server), SHARED_DB_ENV_FILE.
 *
 * No external dependencies; PHP 8.1+ with pdo_mysql.
 */

declare(strict_types=1);

const NGO_TABLES = [
    'form_submissions', 'coming_soon_feedbacks', 'doctor_bookings', 'diagnostic_bookings',
    'email_logs', 'activity_logs', 'doctors', 'diagnostic_tests', 'diagnostic_providers',
    'users', 'password_resets', 'galleries', 'site_settings', 'crowdfunding_campaigns',
    'camp_registrations', 'camp_mail_attempts', 'google_form_config', 'google_form_sync_receipts',
];

const DIAG_TABLES = [
    'roles', 'permissions', 'role_permissions', 'users', 'auth_tokens', 'patients',
    'patient_family_members', 'collection_staff', 'test_categories', 'tests', 'test_packages',
    'test_package_items', 'time_slots', 'laboratory_settings', 'appointment_sequences',
    'appointments', 'appointment_tests', 'appointment_status_history', 'sample_collections',
    'collection_blocked_dates', 'schema_migrations', 'test_imports', 'sample_tracking',
    'laboratory_samples', 'reports', 'report_files', 'invoices', 'payments', 'notifications',
    'contact_messages', 'faqs', 'audit_logs', 'rate_limits', 'crm_lead_sequences', 'crm_leads',
    'crm_activities',
];

const CENTRAL_TABLES = [
    'adm_roles', 'adm_permissions', 'adm_role_permissions',
    'adm_users', 'adm_sessions', 'adm_audit_logs',
];

const SCHEMA_FILES = [
    '00_central_admin.sql',
    '01_ngo_tables.sql',
    '02_diag_tables.sql',
];

// ---------------------------------------------------------------------------
// CLI and environment helpers
// ---------------------------------------------------------------------------

function q(string $identifier): string {
    return '`' . str_replace('`', '``', $identifier) . '`';
}

function loadEnvFile(string $path): void {
    if (!is_file($path) || !is_readable($path)) return;
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) return;
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '#') || !str_contains($line, '=')) continue;
        [$name, $value] = array_map('trim', explode('=', $line, 2));
        if (!preg_match('/^[A-Z0-9_]+$/i', $name)) continue;
        if (strlen($value) >= 2 && (($value[0] === '"' && substr($value, -1) === '"')
            || ($value[0] === "'" && substr($value, -1) === "'"))) {
            $value = substr($value, 1, -1);
        }
        if (getenv($name) === false) putenv($name . '=' . $value);
        $_ENV[$name] = $_ENV[$name] ?? $value;
    }
}

function env(string $key, string $default = ''): string {
    $val = $_ENV[$key] ?? $_SERVER[$key] ?? getenv($key);
    return trim((string) ($val === false || $val === null ? $default : $val));
}

function parseArgs(array $argv): array {
    $opts = [
        'dry-run' => false,
        'verify-only' => false,
        'help' => false,
        'source-site' => 'both',
        'source-db' => '',
        'ngo-users-source' => 'users',
        'diag-users-source' => 'users',
    ];
    for ($i = 1, $n = count($argv); $i < $n; $i++) {
        $arg = $argv[$i];
        if (!str_starts_with($arg, '--')) continue;
        if (str_contains($arg, '=')) {
            [$key, $value] = explode('=', substr($arg, 2), 2);
        } else {
            $key = substr($arg, 2);
            $value = '1';
        }
        if ($key === 'dry-run' || $key === 'verify-only' || $key === 'help') {
            $opts[$key] = true;
        } elseif (array_key_exists($key, $opts)) {
            $opts[$key] = trim($value);
        } else {
            fwrite(STDERR, "Unknown option: --{$key}\n");
            exit(2);
        }
    }
    return $opts;
}

function splitSqlStatements(string $sql): array {
    $statements = [];
    $buf = '';
    $len = strlen($sql);
    $i = 0;
    $inSingle = $inDouble = $inBacktick = $inLineComment = $inBlockComment = false;

    while ($i < $len) {
        $ch = $sql[$i];
        $next = ($i + 1 < $len) ? $sql[$i + 1] : '';

        if ($inLineComment) {
            if ($ch === "\n") { $inLineComment = false; $buf .= "\n"; }
            $i++;
            continue;
        }
        if ($inBlockComment) {
            if ($ch === '*' && $next === '/') { $inBlockComment = false; $i += 2; continue; }
            $i++;
            continue;
        }
        if ($inSingle || $inDouble || $inBacktick) {
            $buf .= $ch;
            if ($ch === '\\' && $inSingle && $next !== '') {
                $buf .= $next;
                $i += 2;
                continue;
            }
            if ($inSingle && $ch === "'") {
                if ($next === "'") { $buf .= $next; $i += 2; continue; }
                $inSingle = false;
            } elseif ($inDouble && $ch === '"') {
                if ($next === '"') { $buf .= $next; $i += 2; continue; }
                $inDouble = false;
            } elseif ($inBacktick && $ch === '`') {
                if ($next === '`') { $buf .= $next; $i += 2; continue; }
                $inBacktick = false;
            }
            $i++;
            continue;
        }
        if ($ch === '-' && $next === '-' && ($i + 2 >= $len || in_array($sql[$i + 2], [' ', "\t", "\n", "\r"], true))) {
            $inLineComment = true;
            $i += 2;
            continue;
        }
        if ($ch === '#') { $inLineComment = true; $i++; continue; }
        if ($ch === '/' && $next === '*') { $inBlockComment = true; $i += 2; continue; }
        if ($ch === "'") { $inSingle = true; $buf .= $ch; $i++; continue; }
        if ($ch === '"') { $inDouble = true; $buf .= $ch; $i++; continue; }
        if ($ch === '`') { $inBacktick = true; $buf .= $ch; $i++; continue; }
        if ($ch === ';') {
            $stmt = trim($buf);
            if ($stmt !== '' && !isCommentOnly($stmt)) $statements[] = $stmt;
            $buf = '';
            $i++;
            continue;
        }
        $buf .= $ch;
        $i++;
    }
    $stmt = trim($buf);
    if ($stmt !== '' && !isCommentOnly($stmt)) $statements[] = $stmt;
    return $statements;
}

function isCommentOnly(string $sql): bool {
    $lines = preg_split('/\r?\n/', $sql) ?: [];
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || str_starts_with($line, '--') || str_starts_with($line, '#')) continue;
        return false;
    }
    return true;
}

// ---------------------------------------------------------------------------
// Schema introspection (read-only)
// ---------------------------------------------------------------------------

function tableExists(PDO $pdo, string $database, string $table): bool {
    $stmt = $pdo->prepare('SHOW TABLES FROM ' . q($database) . ' LIKE :pattern');
    $stmt->execute([':pattern' => addcslashes($table, '_%\\')]);
    return $stmt->fetchColumn() !== false;
}

function tableColumns(PDO $pdo, string $database, string $table): array {
    $stmt = $pdo->query('SHOW COLUMNS FROM ' . q($database) . '.' . q($table));
    return $stmt === false ? [] : $stmt->fetchAll(PDO::FETCH_COLUMN);
}

function tableRowCount(PDO $pdo, string $database, string $table): int {
    $stmt = $pdo->query('SELECT COUNT(*) FROM ' . q($database) . '.' . q($table));
    return $stmt === false ? -1 : (int) $stmt->fetchColumn();
}

function sourceRef(string $sourceDb, string $targetDb, string $table): string {
    return ($sourceDb !== '' && $sourceDb !== $targetDb)
        ? q($sourceDb) . '.' . q($table)
        : q($table);
}

function normalizeDateTime(?string $value): ?string {
    if ($value === null) return null;
    $value = trim($value);
    if ($value === '' || str_starts_with($value, '0000-00-00')) return null;
    return $value;
}

// ---------------------------------------------------------------------------
// Data copy (insert-only, no-op on duplicate keys)
// ---------------------------------------------------------------------------

function copyTable(
    PDO $pdo,
    string $targetDb,
    string $sourceDb,
    string $sourceTable,
    string $targetTable,
    bool $dryRun,
    array &$report
): void {
    $sourceRef = sourceRef($sourceDb, $targetDb, $sourceTable);
    if (!tableExists($pdo, $sourceDb !== '' ? $sourceDb : $targetDb, $sourceTable)) {
        $report['missing_source'][] = $sourceTable;
        return;
    }
    if (!tableExists($pdo, $targetDb, $targetTable)) {
        $report['errors'][] = "Target table missing: {$targetTable} (run schema step first)";
        return;
    }

    $srcCols = tableColumns($pdo, $sourceDb !== '' ? $sourceDb : $targetDb, $sourceTable);
    $dstCols = tableColumns($pdo, $targetDb, $targetTable);
    $common = array_values(array_intersect($dstCols, $srcCols));
    if ($common === []) {
        $report['skipped'][] = ['source' => $sourceTable, 'target' => $targetTable, 'reason' => 'no common columns'];
        return;
    }

    $srcCount = tableRowCount($pdo, $sourceDb !== '' ? $sourceDb : $targetDb, $sourceTable);
    $dstBefore = tableRowCount($pdo, $targetDb, $targetTable);
    $colList = implode(', ', array_map('q', $common));
    $noOpCol = q($targetTable) . '.' . q($common[0]);
    $sql = 'INSERT INTO ' . q($targetTable) . " ({$colList}) SELECT {$colList} FROM {$sourceRef}"
        . ' ON DUPLICATE KEY UPDATE ' . $noOpCol . ' = ' . $noOpCol;

    if ($dryRun) {
        $report['planned'][] = [
            'source' => $sourceTable,
            'target' => $targetTable,
            'source_rows' => $srcCount,
            'target_rows_before' => $dstBefore,
            'common_columns' => count($common),
            'sql' => $sql,
        ];
        return;
    }

    try {
        $affected = (int) $pdo->exec($sql);
        $dstAfter = tableRowCount($pdo, $targetDb, $targetTable);
        // No-op ON DUPLICATE KEY UPDATE: affected rows equals inserted rows;
        // unchanged duplicate rows contribute 0.
        $inserted = ($dstAfter >= $dstBefore) ? ($dstAfter - $dstBefore) : $affected;
        $duplicates = max(0, $srcCount - $inserted);
        $report['copied'][] = [
            'source' => $sourceTable,
            'target' => $targetTable,
            'source_rows' => $srcCount,
            'rows_copied' => $inserted,
            'duplicates_skipped' => $duplicates,
            'target_rows_after' => $dstAfter,
            'common_columns' => count($common),
        ];
        $report['rows_copied'] += $inserted;
        $report['duplicates_skipped'] += $duplicates;
        if ($inserted !== $affected) {
            $report['warnings'][] = "Affected-row/row-delta mismatch on {$sourceTable} -> {$targetTable}: affected={$affected}, delta={$inserted}";
        }
    } catch (Throwable $e) {
        $report['errors'][] = "Copy failed {$sourceTable} -> {$targetTable}: " . $e->getMessage();
    }
}

// ---------------------------------------------------------------------------
// Central user-base consolidation (site-scoped keys, preserved password hashes)
// ---------------------------------------------------------------------------

function mapNgoRole(string $role): string {
    return match ($role) {
        'superadmin', 'super_admin', 'root' => 'super_admin',
        'admin' => 'ngo_admin',
        'manager' => 'ngo_manager',
        default => 'viewer',
    };
}

function mapDiagRole(string $role): string {
    return match ($role) {
        'super_admin', 'superadmin' => 'super_admin',
        'lab_admin', 'admin' => 'diag_admin',
        'crm', 'receptionist', 'test_center', 'patient', 'staff' => 'diag_staff',
        default => 'viewer',
    };
}

function roleIdByName(PDO $pdo, string $roleName): ?int {
    static $cache = [];
    if (array_key_exists($roleName, $cache)) return $cache[$roleName];
    $stmt = $pdo->prepare('SELECT `id` FROM `adm_roles` WHERE `name` = :name LIMIT 1');
    $stmt->execute([':name' => $roleName]);
    $id = $stmt->fetchColumn();
    return $cache[$roleName] = ($id === false ? null : (int) $id);
}

function insertAdmUser(PDO $pdo, array $values, bool $dryRun): int {
    static $stmt = null;
    $sql = 'INSERT INTO `adm_users` (
        `site_key`, `site_scope`, `legacy_user_id`, `name`, `email`, `password_hash`,
        `role_id`, `status`, `session_token_hash`, `session_expires`, `expires_at`,
        `must_change_password`, `password_changed_at`, `last_login`, `last_login_at`,
        `created_at`, `updated_at`, `deleted_at`
    ) VALUES (
        :site_key, :site_scope, :legacy_user_id, :name, :email, :password_hash,
        :role_id, :status, :session_token_hash, :session_expires, :expires_at,
        :must_change_password, :password_changed_at, :last_login, :last_login_at,
        :created_at, :updated_at, :deleted_at
    ) ON DUPLICATE KEY UPDATE `adm_users`.`site_key` = `adm_users`.`site_key`';

    if ($dryRun) return 0;
    if ($stmt === null) $stmt = $pdo->prepare($sql);
    $stmt->execute($values);
    return $stmt->rowCount();
}

function migrateUserBase(
    PDO $pdo,
    string $targetDb,
    string $sourceDb,
    string $site,
    string $sourceTable,
    bool $dryRun,
    array &$report
): void {
    $srcDbRef = $sourceDb !== '' ? $sourceDb : $targetDb;
    $key = $site;
    $result = ['source_table' => $sourceTable, 'source_rows' => 0, 'rows_copied' => 0,
               'duplicates_skipped' => 0, 'role_map' => []];

    if (!tableExists($pdo, $srcDbRef, $sourceTable)) {
        $result['status'] = 'missing_source';
        $report['adm_users'][$key] = $result;
        return;
    }
    if (!$dryRun && !tableExists($pdo, $targetDb, 'adm_users')) {
        $result['status'] = 'target_missing';
        $report['errors'][] = 'Target table missing: adm_users';
        $report['adm_users'][$key] = $result;
        return;
    }

    $prefix = ($site === 'ngo') ? 'ngo:' : 'diag:';
    $scope = $site;

    if ($site === 'ngo') {
        $select = 'SELECT * FROM ' . sourceRef($sourceDb, $targetDb, $sourceTable);
    } else {
        $rolesRef = ($sourceDb !== '' && $sourceDb !== $targetDb)
            ? q($sourceDb) . '.`roles`' : '`roles`';
        $usersRef = sourceRef($sourceDb, $targetDb, $sourceTable);
        $select = 'SELECT u.*, r.`name` AS `diag_role_name` FROM ' . $usersRef . ' u '
            . 'LEFT JOIN ' . $rolesRef . ' r ON r.`id` = u.`role_id`';
    }

    try {
        $rows = $pdo->query($select)->fetchAll(PDO::FETCH_ASSOC);
    } catch (Throwable $e) {
        $result['status'] = 'error';
        $result['error'] = $e->getMessage();
        $report['errors'][] = "adm_users ({$site}) select failed: " . $e->getMessage();
        $report['adm_users'][$key] = $result;
        return;
    }

    $result['source_rows'] = count($rows);
    foreach ($rows as $row) {
        $legacyRole = $site === 'ngo'
            ? strtolower(trim((string) ($row['role'] ?? '')))
            : strtolower(trim((string) ($row['diag_role_name'] ?? '')));
        $admRole = ($site === 'ngo') ? mapNgoRole($legacyRole) : mapDiagRole($legacyRole);
        $result['role_map'][$admRole] = ($result['role_map'][$admRole] ?? 0) + 1;

        $token = ($site === 'ngo' && !empty($row['session_token']))
            ? hash('sha256', (string) $row['session_token']) : null;

        $values = [
            ':site_key' => $prefix . (string) ($row['id'] ?? ''),
            ':site_scope' => $scope,
            ':legacy_user_id' => isset($row['user_id']) ? (string) $row['user_id'] : (string) ($row['id'] ?? ''),
            ':name' => (string) ($row['name'] ?? ''),
            ':email' => (string) ($row['email'] ?? ''),
            ':password_hash' => $row['password_hash'] ?? null,
            ':role_id' => $dryRun ? null : roleIdByName($pdo, $admRole),
            ':status' => (string) ($row['status'] ?? 'active'),
            ':session_token_hash' => $token,
            ':session_expires' => ($site === 'ngo') ? normalizeDateTime($row['session_expires'] ?? null) : null,
            ':expires_at' => null,
            ':must_change_password' => ($site === 'ngo') ? (int) ($row['must_change_password'] ?? 0) : 0,
            ':password_changed_at' => ($site === 'ngo') ? normalizeDateTime($row['password_changed_at'] ?? null) : null,
            ':last_login' => ($site === 'ngo') ? normalizeDateTime($row['last_login'] ?? null) : null,
            ':last_login_at' => ($site === 'diag') ? normalizeDateTime($row['last_login_at'] ?? null) : null,
            ':created_at' => normalizeDateTime($row['created_at'] ?? null),
            ':updated_at' => normalizeDateTime($row['updated_at'] ?? null),
            ':deleted_at' => ($site === 'diag') ? normalizeDateTime($row['deleted_at'] ?? null) : null,
        ];
        // adm_users has NOT NULL defaults for created_at/updated_at; pass SQL NOW() when absent.
        if ($values[':created_at'] === null) $values[':created_at'] = gmdate('Y-m-d H:i:s');
        if ($values[':updated_at'] === null) $values[':updated_at'] = gmdate('Y-m-d H:i:s');

        try {
            $inserted = insertAdmUser($pdo, $values, $dryRun);
            $result['rows_copied'] += $inserted;
        } catch (Throwable $e) {
            $report['errors'][] = "adm_users ({$site}) insert failed for site_key {$values[':site_key']}: " . $e->getMessage();
        }
    }

    $result['duplicates_skipped'] = max(0, $result['source_rows'] - $result['rows_copied']);
    $result['status'] = 'ok';
    $report['adm_users'][$key] = $result;
    $report['rows_copied'] += $result['rows_copied'];
    $report['duplicates_skipped'] += $result['duplicates_skipped'];
}

// ---------------------------------------------------------------------------
// Verification (read-only)
// ---------------------------------------------------------------------------

function runVerification(
    PDO $pdo,
    string $targetDb,
    string $sourceDb,
    string $sourceSite,
    string $ngoUsersSource,
    string $diagUsersSource
): array {
    $expected = array_merge(CENTRAL_TABLES,
        array_map(static fn($t) => 'acf_' . $t, NGO_TABLES),
        array_map(static fn($t) => 'avd_' . $t, DIAG_TABLES));
    $missing = [];
    $rows = [];
    foreach ($expected as $table) {
        if (!tableExists($pdo, $targetDb, $table)) { $missing[] = $table; continue; }
        $rows[$table] = tableRowCount($pdo, $targetDb, $table);
    }

    $srcDbRef = $sourceDb !== '' ? $sourceDb : $targetDb;
    $comparisons = [];
    $groups = [
        'ngo' => ['prefix' => 'acf_', 'tables' => NGO_TABLES],
        'diag' => ['prefix' => 'avd_', 'tables' => DIAG_TABLES],
    ];
    foreach ($groups as $site => $group) {
        if ($sourceSite !== 'both' && $sourceSite !== $site) continue;
        foreach ($group['tables'] as $base) {
            $srcTable = $base;
            if ($base === 'users') {
                $srcTable = ($site === 'ngo') ? $ngoUsersSource : $diagUsersSource;
            }
            if (!tableExists($pdo, $srcDbRef, $srcTable)) continue;
            $targetTable = $group['prefix'] . $base;
            $srcCount = tableRowCount($pdo, $srcDbRef, $srcTable);
            $dstCount = $rows[$targetTable] ?? -1;
            $comparisons[] = [
                'source' => $srcTable,
                'target' => $targetTable,
                'source_rows' => $srcCount,
                'target_rows' => $dstCount,
                'status' => $dstCount >= $srcCount ? 'ok' : 'short',
            ];
        }
    }

    $admByScope = [];
    if (tableExists($pdo, $targetDb, 'adm_users')) {
        $stmt = $pdo->query('SELECT `site_scope`, COUNT(*) AS `n` FROM `adm_users` GROUP BY `site_scope`');
        if ($stmt !== false) {
            foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $r) $admByScope[$r['site_scope']] = (int) $r['n'];
        }
    }

    return [
        'expected_tables' => count($expected),
        'present_tables' => count($rows),
        'missing_tables' => $missing,
        'table_rows' => $rows,
        'source_target_comparisons' => $comparisons,
        'short_tables' => array_values(array_filter($comparisons, static fn($c) => $c['status'] === 'short')),
        'adm_users_by_scope' => $admByScope,
    ];
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

$opts = parseArgs($argv);
if ($opts['help']) {
    echo "Usage: php shared-db/migrations/migrate-shared-db.php [options]\n"
        . "  --dry-run                    Preview actions without writing\n"
        . "  --verify-only                Read-only schema and row-count verification\n"
        . "  --source-site=both|ngo|diag  Restrict migration to one site's table group\n"
        . "  --source-db=DB_NAME          Read unprefixed source tables from another DB on the same server\n"
        . "  --ngo-users-source=TABLE     Staging table name for NGO users (default: users)\n"
        . "  --diag-users-source=TABLE    Staging table name for Diagnostics users (default: users)\n";
    exit(0);
}

$envFile = env('SHARED_DB_ENV_FILE', dirname(__DIR__) . '/config/shared-db.env');
loadEnvFile($envFile);
loadEnvFile(dirname(__DIR__) . '/config/shared-db.env.local');

$targetDb = env('SHARED_DB_NAME');
$host = env('SHARED_DB_HOST', '127.0.0.1');
$port = env('SHARED_DB_PORT', '3306');
$user = env('SHARED_DB_USER');
$pass = env('SHARED_DB_PASS');
$sourceDb = (string) ($opts['source-db'] !== '' ? $opts['source-db'] : env('SHARED_DB_SOURCE_NAME'));
$sourceSite = (string) $opts['source-site'];
$ngoUsersSource = ($opts['ngo-users-source'] !== 'users')
    ? (string) $opts['ngo-users-source']
    : env('SHARED_DB_NGO_USERS_SOURCE', 'users');
$diagUsersSource = ($opts['diag-users-source'] !== 'users')
    ? (string) $opts['diag-users-source']
    : env('SHARED_DB_DIAG_USERS_SOURCE', 'users');
$dryRun = (bool) $opts['dry-run'];
$verifyOnly = (bool) $opts['verify-only'];
$mode = $verifyOnly ? 'verify-only' : ($dryRun ? 'dry-run' : 'migrate');

$report = [
    'mode' => $mode,
    'source_site' => $sourceSite,
    'target_database' => $targetDb,
    'source_database' => $sourceDb !== '' ? $sourceDb : $targetDb,
    'schema' => ['files' => [], 'statements_executed' => 0],
    'rows_copied' => 0,
    'duplicates_skipped' => 0,
    'copied' => [],
    'planned' => [],
    'missing_source' => [],
    'skipped' => [],
    'adm_users' => [],
    'warnings' => [],
    'errors' => [],
    'verification' => null,
];

if (!in_array($sourceSite, ['both', 'ngo', 'diag'], true)) {
    $report['errors'][] = 'Invalid --source-site value (expected both, ngo or diag)';
    echo json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n";
    exit(2);
}
if ($targetDb === '' || $user === '') {
    $report['errors'][] = 'SHARED_DB_NAME and SHARED_DB_USER are required';
    echo json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n";
    exit(2);
}

try {
    $dsn = "mysql:host={$host};port={$port};dbname={$targetDb};charset=utf8mb4";
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (Throwable $e) {
    $report['errors'][] = 'Database connection failed: ' . $e->getMessage();
    echo json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) . "\n";
    exit(1);
}

// Step 1: idempotent schema creation (skipped in read-only modes)
if (!$dryRun && !$verifyOnly) {
    foreach (SCHEMA_FILES as $file) {
        $path = dirname(__DIR__) . '/schema/' . $file;
        if (!is_file($path)) {
            $report['errors'][] = "Schema file missing: {$path}";
            continue;
        }
        $statements = splitSqlStatements((string) file_get_contents($path));
        foreach ($statements as $stmt) {
            if (preg_match('/^\s*DROP\s+TABLE\b/i', $stmt)) {
                $report['errors'][] = "Refusing DROP TABLE in {$file}";
                continue;
            }
            try {
                $pdo->exec($stmt);
                $report['schema']['statements_executed']++;
            } catch (Throwable $e) {
                $report['errors'][] = "Schema error in {$file}: " . $e->getMessage();
            }
        }
        $report['schema']['files'][] = ['file' => $file, 'statements' => count($statements), 'executed' => true];
    }
} else {
    foreach (SCHEMA_FILES as $file) {
        $path = dirname(__DIR__) . '/schema/' . $file;
        $report['schema']['files'][] = [
            'file' => $file,
            'statements' => is_file($path) ? count(splitSqlStatements((string) file_get_contents($path))) : 0,
            'executed' => false,
        ];
    }
}

// Step 2: data migration (never in verify-only)
if (!$verifyOnly) {
    // Both legacy sites had an unprefixed `users` table. In a single-database
    // migration they cannot coexist unprefixed; require explicit disambiguation.
    $usersCollision = ($sourceDb === '' || $sourceDb === $targetDb)
        && $sourceSite === 'both'
        && $ngoUsersSource === 'users'
        && $diagUsersSource === 'users';

    $inferredUsersSite = null;
    if ($usersCollision && tableExists($pdo, $targetDb, 'users')) {
        // The two legacy `users` schemas are distinguishable by their columns:
        // NGO has user_id + role + session_token; Diagnostics has role_id + is_demo.
        $uCols = tableColumns($pdo, $targetDb, 'users');
        $looksNgo = in_array('user_id', $uCols, true) && in_array('role', $uCols, true);
        $looksDiag = in_array('role_id', $uCols, true) && in_array('is_demo', $uCols, true);
        if ($looksNgo xor $looksDiag) {
            $inferredUsersSite = $looksNgo ? 'ngo' : 'diag';
            $report['warnings'][] = "Single unprefixed `users` table identified as {$inferredUsersSite} by its columns; "
                . 'only that site\'s users were copied. Run a second pass with --source-site= and staging table names for the other site.';
        }
    }
    if ($usersCollision && $inferredUsersSite === null) {
        $report['warnings'][] = 'Both NGO and Diagnostics source users tables are named `users` in the same database '
            . 'and the schema could not identify the site. Run two passes with --source-site=ngo and '
            . '--source-site=diag, or use --ngo-users-source / --diag-users-source staging table names. '
            . 'Site users and adm_users consolidation were skipped to avoid cross-site mixing.';
    }

    $groups = [
        'ngo' => ['prefix' => 'acf_', 'tables' => NGO_TABLES, 'users_source' => $ngoUsersSource],
        'diag' => ['prefix' => 'avd_', 'tables' => DIAG_TABLES, 'users_source' => $diagUsersSource],
    ];
    foreach ($groups as $site => $group) {
        if ($sourceSite !== 'both' && $sourceSite !== $site) continue;
        foreach ($group['tables'] as $base) {
            $srcTable = ($base === 'users') ? $group['users_source'] : $base;
            if ($base === 'users' && $usersCollision && $inferredUsersSite !== $site) {
                $report['skipped'][] = ['source' => $srcTable, 'target' => $group['prefix'] . $base,
                    'reason' => $inferredUsersSite === null
                        ? 'ambiguous users source; disambiguate with --source-site or staging table names'
                        : "unprefixed users belongs to {$inferredUsersSite}, not {$site}"];
                continue;
            }
            copyTable($pdo, $targetDb, $sourceDb, $srcTable, $group['prefix'] . $base, $dryRun, $report);
        }
    }

    foreach (['ngo' => $ngoUsersSource, 'diag' => $diagUsersSource] as $site => $usersSource) {
        if ($sourceSite !== 'both' && $sourceSite !== $site) continue;
        if ($usersCollision && $inferredUsersSite !== $site) continue;
        migrateUserBase($pdo, $targetDb, $sourceDb, $site, $usersSource, $dryRun, $report);
    }
}

// Step 3: read-only verification (all modes)
$report['verification'] = runVerification($pdo, $targetDb, $sourceDb, $sourceSite, $ngoUsersSource, $diagUsersSource);

$exitCode = ($report['errors'] === []) ? 0 : 1;
echo json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE) . "\n";
exit($exitCode);
