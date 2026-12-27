<?php

declare(strict_types=1);

// Refuse web execution before loading bootstrap or application configuration.
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit(1);
}

function fail(string $message): never
{
    fwrite(STDERR, "ERROR: {$message}\n");
    exit(1);
}

function usage(): never
{
    fwrite(STDERR, "Usage: php backend/scripts/seed_admin_users.php /absolute/path/admin-users.json [--rotate-password] [--apply --db-name=EXACT]\n");
    exit(2);
}

// Keep uncaught exceptions (including failures before the transaction catch)
// from rendering a trace or exception text that might contain input values.
set_exception_handler(static function (Throwable $e): never {
    fail('Operation failed. Review server-side logs; exception details are not displayed.');
});

$args = array_slice($argv, 1);
$inputPath = null;
$apply = false;
$rotate = false;
$expectedDb = null;
foreach ($args as $arg) {
    if ($arg === '--apply') {
        $apply = true;
    } elseif ($arg === '--rotate-password') {
        $rotate = true;
    } elseif (str_starts_with($arg, '--db-name=')) {
        $expectedDb = substr($arg, strlen('--db-name='));
    } elseif (str_starts_with($arg, '--') || $inputPath !== null) {
        usage();
    } else {
        $inputPath = $arg;
    }
}
if ($inputPath === null || ($apply && ($expectedDb === null || $expectedDb === '')) || (!$apply && $expectedDb !== null) || ($rotate && !$apply)) {
    usage();
}

$realInput = realpath($inputPath);
$repoRoot = realpath(dirname(__DIR__, 2));
if ($realInput === false || !is_file($realInput) || !is_readable($realInput) || $repoRoot === false) {
    fail('Input file must exist and be readable.');
}
$inside = static fn(string $path, string $root): bool => $path === $root || str_starts_with($path, rtrim($root, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR);
if ($inside($realInput, $repoRoot)) {
    fail('Input JSON must be outside the repository and web root.');
}
$documentRoot = (string) ($_SERVER['DOCUMENT_ROOT'] ?? '');
if ($documentRoot !== '' && ($realDocRoot = realpath($documentRoot)) !== false && $inside($realInput, $realDocRoot)) {
    fail('Input JSON must be outside the web root.');
}
$perms = fileperms($realInput);
if ($perms === false || ($perms & 0077) !== 0) {
    fail('Input file permissions are too broad; restrict access to its owner (for example chmod 600).');
}
$raw = file_get_contents($realInput);
if ($raw === false || strlen($raw) > 65536) {
    fail('Input file could not be read or exceeds 64 KiB.');
}
try {
    $payload = json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
} catch (JsonException $e) {
    fail('Input file contains invalid JSON.');
}
if (!is_array($payload) || array_is_list($payload) === false || count($payload) < 1 || count($payload) > 50) {
    fail('JSON root must be a non-empty array of at most 50 entries.');
}
unset($raw);

$entries = [];
$seen = [];
foreach ($payload as $index => $entry) {
    $where = 'entry ' . ($index + 1);
    if (!is_array($entry) || array_is_list($entry)) {
        fail("{$where} must be an object.");
    }
    $allowed = ['name', 'email', 'role', 'phone', 'status', 'password'];
    if (array_diff(array_keys($entry), $allowed) || !isset($entry['name'], $entry['email'], $entry['role'])) {
        fail("{$where} has missing or unsupported fields.");
    }
    if (!is_string($entry['name']) || !is_string($entry['email']) || !is_string($entry['role'])
        || (array_key_exists('phone', $entry) && $entry['phone'] !== null && !is_string($entry['phone']))
        || (array_key_exists('status', $entry) && !is_string($entry['status']))
        || (array_key_exists('password', $entry) && !is_string($entry['password']))) {
        fail("{$where} contains invalid field types.");
    }
    $name = trim((string) $entry['name']);
    $email = strtolower(trim((string) $entry['email']));
    $role = (string) $entry['role'];
    $phone = isset($entry['phone']) ? trim((string) $entry['phone']) : null;
    $status = $entry['status'] ?? 'active';
    $password = $entry['password'] ?? null;
    if ($name === '' || strlen($name) > 150 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 190
        || !in_array($role, ['super_admin', 'lab_admin'], true)
        || ($phone !== null && strlen($phone) > 20)
        || !in_array($status, ['active', 'inactive'], true)
        || ($password !== null && (!is_string($password) || strlen($password) < 8 || strlen($password) > 72))) {
        fail("{$where} contains invalid values.");
    }
    if (isset($seen[$email])) {
        fail("Duplicate email in input (entry " . ($index + 1) . ').');
    }
    $seen[$email] = true;
    $entries[] = compact('name', 'email', 'role', 'phone', 'status', 'password');
}
unset($payload);

require __DIR__ . '/../config/bootstrap.php';
$pdo = Database::pdo();
$actualDb = (string) $pdo->query('SELECT DATABASE()')->fetchColumn();
$configuredDb = (string) config('db.name', '');
if ($actualDb === '' || $actualDb !== $configuredDb || ($apply && $actualDb !== $expectedDb)) {
    fail('Database identity mismatch; configured, connected, and explicitly confirmed names must match.');
}

$roles = [];
foreach ($pdo->query("SELECT id, name FROM roles WHERE name IN ('super_admin','lab_admin')")->fetchAll() as $row) {
    $roles[(string) $row['name']] = (int) $row['id'];
}
foreach (['super_admin', 'lab_admin'] as $requiredRole) {
    if (!isset($roles[$requiredRole])) {
        fail("Required role '{$requiredRole}' is missing; no changes made.");
    }
}
$plans = [];
foreach ($entries as $entry) {
    $stmt = $pdo->prepare(
        'SELECT u.id, u.role_id, u.status, u.is_demo, u.deleted_at, u.phone, r.name AS role_name
         FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = ?'
    );
    $stmt->execute([$entry['email']]);
    $existing = $stmt->fetch();
    if ($existing === false) {
        if ($entry['password'] === null) {
            fail('Every new account requires a password in the protected JSON input.');
        }
        $plans[] = ['kind' => 'insert', 'entry' => $entry];
        continue;
    }
    if ($existing['deleted_at'] !== null || (int) $existing['is_demo'] !== 0
        || !in_array($existing['role_name'], ['super_admin', 'lab_admin'], true)
        || $existing['role_name'] !== $entry['role'] || $existing['status'] !== 'active') {
        fail('An email matches an ineligible, non-active, demo, deleted, patient, or differently-role account; refusing changes.');
    }
    if ($entry['password'] !== null && !$rotate) {
        fail('Password supplied for an existing account; use --rotate-password with --apply to rotate explicitly.');
    }
    $plans[] = ['kind' => 'update', 'entry' => $entry, 'id' => (int) $existing['id'], 'phone' => $existing['phone']];
}

$activeSupers = (int) $pdo->query(
    "SELECT COUNT(*) FROM users u JOIN roles r ON r.id=u.role_id
     WHERE r.name='super_admin' AND u.status='active' AND u.deleted_at IS NULL AND u.is_demo=0"
)->fetchColumn();
$nextSupers = $activeSupers;
foreach ($plans as $plan) {
    if ($plan['kind'] === 'insert' && $plan['entry']['role'] === 'super_admin' && $plan['entry']['status'] === 'active') {
        $nextSupers++;
    }
}
if ($nextSupers < 1) {
    fail('Batch would leave no active, non-deleted Super Admin.');
}

echo 'Admin seeder — database ' . $actualDb . ' — ' . ($apply ? 'APPLY' : 'DRY RUN') . "\n";
foreach ($plans as $plan) {
    echo '  ' . $plan['kind'] . ' ' . $plan['entry']['role'] . ' ' . $plan['entry']['email']
        . ($plan['kind'] === 'update' ? ' (name/phone only' . ($plan['entry']['password'] !== null ? ' + password rotation' : '') . ')' : '') . "\n";
}
if (!$apply) {
    echo "Dry run only; no database writes performed.\n";
    exit(0);
}

try {
    Database::transaction(function (PDO $pdo) use ($plans, $roles): void {
        // Lock and revalidate every planned update before the first write.
        foreach ($plans as $plan) {
            if ($plan['kind'] === 'insert') {
                $stmt = $pdo->prepare('SELECT id FROM users WHERE email=? FOR UPDATE');
                $stmt->execute([$plan['entry']['email']]);
                if ($stmt->fetch() !== false) {
                    throw new RuntimeException('A planned new account email was registered after planning.');
                }
                continue;
            }
            if ($plan['kind'] !== 'update') {
                continue;
            }
            $e = $plan['entry'];
            $stmt = $pdo->prepare(
                'SELECT u.id, u.email, u.status, u.is_demo, u.deleted_at, r.name AS role_name
                 FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=? FOR UPDATE'
            );
            $stmt->execute([$plan['id']]);
            $current = $stmt->fetch();
            if ($current === false || (string) $current['email'] !== $e['email']
                || $current['deleted_at'] !== null || (int) $current['is_demo'] !== 0
                || $current['status'] !== 'active' || $current['role_name'] !== $e['role']
                || !in_array($current['role_name'], ['super_admin', 'lab_admin'], true)) {
                throw new RuntimeException('An existing account changed or became ineligible after planning.');
            }
        }
        foreach ($plans as $plan) {
            $e = $plan['entry'];
            if ($plan['kind'] === 'insert') {
                $stmt = $pdo->prepare(
                    'INSERT INTO users (role_id,name,email,phone,password_hash,status,is_demo,created_at,updated_at)
                     VALUES (?,?,?,?,?,?,0,NOW(),NOW())'
                );
                $stmt->execute([$roles[$e['role']], $e['name'], $e['email'], $e['phone'], password_hash($e['password'], PASSWORD_BCRYPT), $e['status']]);
                $id = (int) $pdo->lastInsertId();
                $action = 'admin.seeded';
            } else {
                $id = $plan['id'];
                $stmt = $pdo->prepare('UPDATE users SET name=?, phone=?, updated_at=NOW() WHERE id=?');
                $stmt->execute([$e['name'], $e['phone'] ?? $plan['phone'], $id]);
                $action = 'admin.seed_updated';
                if ($e['password'] !== null) {
                    $stmt = $pdo->prepare('UPDATE users SET password_hash=?, updated_at=NOW() WHERE id=?');
                    $stmt->execute([password_hash($e['password'], PASSWORD_BCRYPT), $id]);
                    $stmt = $pdo->prepare('DELETE FROM auth_tokens WHERE user_id=?');
                    $stmt->execute([$id]);
                }
            }
            $metadata = json_encode(['email' => $e['email'], 'role' => $e['role']], JSON_THROW_ON_ERROR);
            $audit = $pdo->prepare(
                'INSERT INTO audit_logs (user_id,action,entity_type,entity_id,ip_address,user_agent,metadata,created_at)
                 VALUES (NULL,?,?,?,NULL,?,?,NOW())'
            );
            $audit->execute([$action, 'users', (string) $id, 'CLI admin seeder', $metadata]);
        }
        // Lock all currently eligible, real Super Admin rows before checking
        // the invariant; newly inserted rows in this transaction are included.
        $lockedSupers = $pdo->query(
            "SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id
             WHERE r.name='super_admin' AND u.status='active' AND u.deleted_at IS NULL AND u.is_demo=0
             ORDER BY u.id FOR UPDATE"
        )->fetchAll();
        $remaining = count($lockedSupers);
        if ($remaining < 1) {
            throw new RuntimeException('Safety check failed: no active Super Admin remains.');
        }
    });
} catch (Throwable $e) {
    fail('Transaction failed and was rolled back. Review server-side database logs; no exception details or secrets are displayed.');
}
echo 'Applied ' . count($plans) . ' account operation(s). No passwords were displayed.' . "\n";
