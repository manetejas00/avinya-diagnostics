<?php

declare(strict_types=1);

/**
 * No-database static regression checks for one-time Super Admin bootstrap.
 *
 * This test reads source only. It does not load the application bootstrap,
 * connect to a database, or submit a bootstrap request/payload.
 */
$root = dirname(__DIR__, 2);
$files = [
    'api' => $root . '/backend/routes/api.php',
    'auth' => $root . '/backend/controllers/AuthController.php',
    'app' => $root . '/src/App.jsx',
    'ui' => $root . '/src/pages/public/BootstrapSuperAdminPage.jsx',
];
$source = [];
$failures = [];
$passed = 0;

foreach ($files as $key => $path) {
    $contents = file_get_contents($path);
    if ($contents === false) {
        fwrite(STDERR, "FAIL: unable to read {$path}\n");
        exit(1);
    }
    $source[$key] = $contents;
}

$checks = [
    'POST API route registered' => static fn (): bool =>
        str_contains($source['api'], "\$router->post('/auth/bootstrap-super-admin', [AuthController::class, 'bootstrapSuperAdmin']);"),
    'bootstrap API is gated by configured environment secret' => static fn (): bool =>
        str_contains($source['auth'], "Env::get('ADMIN_BOOTSTRAP_SECRET')")
        && str_contains($source['auth'], 'strlen($configuredSecret) < 32'),
    'secret comparison uses hash_equals and invalid secret returns 403' => static fn (): bool =>
        str_contains($source['auth'], 'hash_equals($configuredSecret, $providedSecret)')
        && preg_match("/Bootstrap authentication failed\.', 403/", $source['auth']) === 1,
    'transaction serializes attempts with a role row lock' => static fn (): bool =>
        str_contains($source['auth'], 'Database::transaction(')
        && str_contains($source['auth'], "SELECT id FROM roles WHERE name = 'super_admin' FOR UPDATE"),
    'active non-demo non-deleted Super Admin invariant is checked' => static fn (): bool =>
        str_contains($source['auth'], "r.name = 'super_admin' AND u.status = 'active'")
        && str_contains($source['auth'], 'u.is_demo = 0 AND u.deleted_at IS NULL'),
    'all email collisions are refused before insertion' => static fn (): bool =>
        str_contains($source['auth'], "SELECT id FROM users WHERE email = ? LIMIT 1")
        && str_contains($source['auth'], 'This email address cannot be used.')
        && strpos($source['auth'], "SELECT id FROM users WHERE email = ? LIMIT 1")
            < strpos($source['auth'], "'INSERT INTO users"),
    'password is hashed and enforces 12 to 72 bytes' => static fn (): bool =>
        str_contains($source['auth'], "'password' => 'required|string|min:12|max:72|confirmed'")
        && str_contains($source['auth'], "strlen((string) \$input['password']) > 72")
        && str_contains($source['auth'], 'password_hash((string) $input[\'password\'], PASSWORD_BCRYPT)'),
    'audit insert is part of the same transaction' => static fn (): bool =>
        str_contains($source['auth'], "'auth.super_admin_bootstrapped'")
        && strpos($source['auth'], 'Database::transaction(')
            < strpos($source['auth'], 'INSERT INTO audit_logs'),
    'bootstrap response does not create or return a session token' => static fn (): bool =>
        str_contains($source['auth'], "Response::created(['user' => \$user]")
        && !str_contains(substr($source['auth'], strpos($source['auth'], 'public function bootstrapSuperAdmin'), strpos($source['auth'], 'private static function userPayload') - strpos($source['auth'], 'public function bootstrapSuperAdmin')), 'session_token')
        && !str_contains(substr($source['auth'], strpos($source['auth'], 'public function bootstrapSuperAdmin'), strpos($source['auth'], 'private static function userPayload') - strpos($source['auth'], 'public function bootstrapSuperAdmin')), 'token'),
    'UI route and bootstrap screen exist' => static fn (): bool =>
        str_contains($source['app'], 'path="/setup/super-admin"')
        && str_contains($source['app'], '<BootstrapSuperAdminPage />')
        && str_contains($source['ui'], "api.post('/auth/bootstrap-super-admin'"),
    'UI does not persist the secret and clears it after completion/failure' => static fn (): bool =>
        !preg_match('/\b(localStorage|sessionStorage|document\.cookie)\b/', $source['ui'])
        && str_contains($source['ui'], 'setForm(initialForm)')
        && str_contains($source['ui'], 'bootstrap_secret: \'\''),
];

foreach ($checks as $name => $check) {
    try {
        if (!$check()) {
            $failures[] = $name;
        } else {
            $passed++;
        }
    } catch (Throwable $error) {
        $failures[] = $name . ': ' . $error->getMessage();
    }
}

if ($failures !== []) {
    foreach ($failures as $failure) {
        fwrite(STDERR, "FAIL: {$failure}\n");
    }
    fwrite(STDERR, "FAIL: {$passed} passed, " . count($failures) . " failed.\n");
    exit(1);
}

fwrite(STDOUT, "PASS: {$passed} bootstrap Super Admin no-DB static regression checks.\n");
