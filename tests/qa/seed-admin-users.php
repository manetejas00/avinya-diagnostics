<?php

declare(strict_types=1);

/**
 * No-DB regression coverage for backend/scripts/seed_admin_users.php.
 *
 * Every payload below is deliberately invalid and must be rejected before the
 * application bootstrap (and therefore before any database connection).
 */
$script = dirname(__DIR__, 2) . '/backend/scripts/seed_admin_users.php';
$tempRoot = sys_get_temp_dir() . '/seed-admin-users-qa-' . bin2hex(random_bytes(12));
$failures = [];
$passed = 0;

function runSeeder(array $arguments): array
{
    global $script;
    $command = array_merge([PHP_BINARY, $script], $arguments);
    $pipes = [];
    $process = proc_open($command, [
        0 => ['pipe', 'r'],
        1 => ['pipe', 'w'],
        2 => ['pipe', 'w'],
    ], $pipes);
    if (!is_resource($process)) {
        throw new RuntimeException('Unable to start seeder subprocess.');
    }
    fclose($pipes[0]);
    $stdout = stream_get_contents($pipes[1]);
    fclose($pipes[1]);
    $stderr = stream_get_contents($pipes[2]);
    fclose($pipes[2]);
    return [proc_close($process), (string) $stdout, (string) $stderr];
}

function checkCase(string $name, array $arguments, int $expectedExit, string $expectedMessage): void
{
    global $failures, $passed;
    try {
        [$exit, $stdout, $stderr] = runSeeder($arguments);
        if ($exit !== $expectedExit || !str_contains($stderr, $expectedMessage)) {
            $failures[] = "{$name}: expected exit {$expectedExit} and stderr containing "
                . var_export($expectedMessage, true) . "; got exit {$exit}, stdout "
                . var_export($stdout, true) . ', stderr ' . var_export($stderr, true);
            return;
        }
        $passed++;
    } catch (Throwable $error) {
        $failures[] = "{$name}: " . $error->getMessage();
    }
}

function writeFixture(string $directory, string $name, string $contents, int $mode = 0600): string
{
    $path = $directory . '/' . $name;
    if (file_put_contents($path, $contents) === false || !chmod($path, $mode)) {
        throw new RuntimeException("Unable to prepare fixture {$name}.");
    }
    return $path;
}

try {
    if (!mkdir($tempRoot, 0700) || !chmod($tempRoot, 0700)) {
        throw new RuntimeException('Unable to create private temporary directory.');
    }

    checkCase('missing input', [], 2, 'Usage:');
    checkCase('unknown option', ['--unknown'], 2, 'Usage:');
    checkCase('extra positional argument', ['/unused', '/extra'], 2, 'Usage:');
    checkCase('apply missing database confirmation', ['/unused', '--apply'], 2, 'Usage:');
    checkCase('rotate without apply', ['/unused', '--rotate-password'], 2, 'Usage:');
    checkCase('db name without apply', ['/unused', '--db-name=example'], 2, 'Usage:');
    checkCase('nonexistent input', [$tempRoot . '/missing.json'], 1, 'Input file must exist and be readable.');

    $invalidJson = writeFixture($tempRoot, 'malformed.json', '{"not-json":');
    checkCase('malformed JSON', [$invalidJson], 1, 'Input file contains invalid JSON.');

    $cases = [
        'object root' => ['{"entry":{"name":"A","email":"a@example.test","role":"lab_admin"}}', 'JSON root must be a non-empty array'],
        'empty list' => ['[]', 'JSON root must be a non-empty array'],
        'unsupported field' => ['[{"name":"A","email":"a@example.test","role":"lab_admin","extra":true}]', 'has missing or unsupported fields'],
        'wrong required field type' => ['[{"name":7,"email":"a@example.test","role":"lab_admin"}]', 'contains invalid field types'],
        'wrong email field type' => ['[{"name":"A","email":7,"role":"lab_admin"}]', 'contains invalid field types'],
        'wrong role field type' => ['[{"name":"A","email":"a@example.test","role":7}]', 'contains invalid field types'],
        'wrong optional field type' => ['[{"name":"A","email":"a@example.test","role":"lab_admin","phone":7}]', 'contains invalid field types'],
        'wrong status field type' => ['[{"name":"A","email":"a@example.test","role":"lab_admin","status":7}]', 'contains invalid field types'],
        'wrong password field type' => ['[{"name":"A","email":"a@example.test","role":"lab_admin","password":7}]', 'contains invalid field types'],
        'array entry is not an object' => ['["not-an-object"]', 'must be an object.'],
        'invalid email' => ['[{"name":"A","email":"not-an-email","role":"lab_admin"}]', 'contains invalid values'],
        'invalid role' => ['[{"name":"A","email":"a@example.test","role":"patient"}]', 'contains invalid values'],
    ];
    foreach ($cases as $name => [$json, $message]) {
        $path = writeFixture($tempRoot, preg_replace('/[^a-z]+/i', '-', $name) . '.json', $json);
        checkCase($name, [$path], 1, $message);
    }

    $broadPermissions = writeFixture($tempRoot, 'broad-permissions.json', '[]', 0644);
    checkCase('too-broad file permissions', [$broadPermissions], 1, 'Input file permissions are too broad');

    // The seeder checks repository containment before permissions or JSON.
    checkCase('repository path rejection', [$script], 1, 'Input JSON must be outside the repository and web root.');
} finally {
    if (is_dir($tempRoot)) {
        $items = scandir($tempRoot);
        if ($items !== false) {
            foreach ($items as $item) {
                if ($item !== '.' && $item !== '..') {
                    $path = $tempRoot . '/' . $item;
                    if (is_file($path) || is_link($path)) {
                        unlink($path);
                    }
                }
            }
        }
        rmdir($tempRoot);
    }
}

if ($failures !== []) {
    foreach ($failures as $failure) {
        fwrite(STDERR, "FAIL: {$failure}\n");
    }
    fwrite(STDERR, "FAIL: {$passed} passed, " . count($failures) . " failed.\n");
    exit(1);
}

fwrite(STDOUT, "PASS: {$passed} seed_admin_users no-DB regression cases.\n");
