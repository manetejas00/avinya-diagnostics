<?php

declare(strict_types=1);

// Package-only, CLI-only production seeder. Dry-run is the default.
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit(1);
}

require __DIR__ . '/../config/bootstrap.php';

function failSeed(string $message): never
{
    fwrite(STDERR, "ERROR: {$message}\n");
    exit(1);
}

$apply = in_array('--apply', $argv ?? [], true);
$expectedDb = null;
foreach (array_slice($argv ?? [], 1) as $arg) {
    if ($arg === '--apply') {
        continue;
    }
    if (str_starts_with($arg, '--db-name=')) {
        $expectedDb = substr($arg, strlen('--db-name='));
        continue;
    }
    failSeed('Unknown argument.');
}
if ($apply && ($expectedDb === null || $expectedDb === '')) {
    failSeed('Apply requires --db-name=EXACT_DATABASE_NAME.');
}
if (!$apply && $expectedDb !== null) {
    failSeed('Do not provide --db-name during dry-run.');
}

$databaseName = (string) config('db.name', '');
if ($databaseName === '') {
    failSeed('Configured database name is unavailable.');
}
if ($apply && !hash_equals($databaseName, (string) $expectedDb)) {
    failSeed('Configured database name does not match the explicit apply target.');
}

$packageName = 'Cancer-Related Tests Package';
$packageSlug = 'cancer-related-tests-package';
$packageDescription = 'Includes selected cancer-related laboratory tests. Use only when recommended by a qualified clinician; results require clinician interpretation. This bundle is not a general cancer screening panel.';
$codes = ['PR161', 'CB071', 'CB106'];
$placeholders = implode(',', array_fill(0, count($codes), '?'));
$tests = Database::fetchAll(
    "SELECT id, code, name, price, report_turnaround_hours, home_collection_available
     FROM tests
     WHERE code IN ({$placeholders}) AND status = 'active' AND deleted_at IS NULL AND price > 0
     ORDER BY code",
    $codes
);
$byCode = [];
foreach ($tests as $test) {
    $byCode[(string) $test['code']] = $test;
}
if (count($byCode) !== count($codes)) {
    failSeed('One or more required catalogue tests are missing, inactive, deleted, or unpriced. No changes made.');
}

$selected = array_map(static fn(string $code): array => $byCode[$code], $codes);
$baseAmount = array_sum(array_map(static fn(array $test): float => (float) $test['price'], $selected));
$packagePrice = round($baseAmount * 0.90, 2);
$turnaroundHours = max(array_map(static fn(array $test): int => (int) $test['report_turnaround_hours'], $selected));
$homeCollection = !in_array(0, array_map(static fn(array $test): int => (int) $test['home_collection_available'], $selected), true);
$testIds = array_map(static fn(array $test): int => (int) $test['id'], $selected);

$existing = Database::fetchOne(
    'SELECT id, name, slug, description, price, report_turnaround_hours, home_collection_available, status, deleted_at
     FROM test_packages WHERE slug = ?',
    [$packageSlug]
);
if ($existing !== null) {
    $existingItems = Database::fetchAll(
        'SELECT t.code FROM test_package_items i JOIN tests t ON t.id = i.test_id
         WHERE i.package_id = ? AND i.deleted_at IS NULL ORDER BY t.code',
        [(int) $existing['id']]
    );
    $existingCodes = array_map(static fn(array $row): string => (string) $row['code'], $existingItems);
    sort($existingCodes);
    $expectedCodes = $codes;
    sort($expectedCodes);
    $same = $existing['name'] === $packageName
        && $existing['description'] === $packageDescription
        && abs((float) $existing['price'] - $packagePrice) < 0.01
        && (int) $existing['report_turnaround_hours'] === $turnaroundHours
        && (int) $existing['home_collection_available'] === (int) $homeCollection
        && $existing['status'] === 'active'
        && $existing['deleted_at'] === null
        && $existingCodes === $expectedCodes;
    if (!$same) {
        failSeed('A package with this slug already exists but differs from the approved definition. No changes made.');
    }
    echo "Already present and exact; no changes required.\n";
    echo "Database: {$databaseName}\nPackage: {$packageName}\nPrice: ₹" . number_format($packagePrice, 2, '.', '') . "\n";
    exit(0);
}

echo 'Mode: ' . ($apply ? 'APPLY' : 'DRY RUN') . "\n";
echo "Database: {$databaseName}\n";
echo "Package: {$packageName}\n";
echo 'Tests: ' . implode(', ', $codes) . "\n";
echo 'Current test price total: ₹' . number_format($baseAmount, 2, '.', '') . "\n";
echo '10%-off package price: ₹' . number_format($packagePrice, 2, '.', '') . "\n";
echo "Turnaround: {$turnaroundHours} hours\n";
echo 'Home collection: ' . ($homeCollection ? 'available for all included tests' : 'not available for all included tests') . "\n";
if (!$apply) {
    echo "Dry run only. To apply, back up the verified Diagnostics database and pass --apply --db-name={$databaseName}.\n";
    exit(0);
}

$slugIndex = Database::fetchOne(
    "SELECT COUNT(*) AS c
     FROM (
         SELECT index_name
         FROM information_schema.statistics
         WHERE table_schema = DATABASE() AND table_name = 'test_packages'
           AND index_name = 'uq_test_packages_slug' AND non_unique = 0
         GROUP BY index_name
         HAVING COUNT(*) = 1 AND MAX(column_name = 'slug') = 1
     ) AS exact_slug_index"
);
if ((int) ($slugIndex['c'] ?? 0) < 1) {
    failSeed('Expected unique package-slug index is missing. No changes made.');
}

try {
    $inserted = Database::transaction(static function () use (
        $packageName,
        $packageSlug,
        $packageDescription,
        $packagePrice,
        $turnaroundHours,
        $homeCollection,
        $codes
    ): bool {
        // Lock and revalidate catalogue rows in the write transaction so concurrent
        // edits cannot change price, status, TAT, or collection availability mid-seed.
        $placeholders = implode(',', array_fill(0, count($codes), '?'));
        $lockedTests = Database::fetchAll(
            "SELECT id, code, price, report_turnaround_hours, home_collection_available
             FROM tests
             WHERE code IN ({$placeholders}) AND status = 'active' AND deleted_at IS NULL AND price > 0
             ORDER BY code FOR UPDATE",
            $codes
        );
        if (count($lockedTests) !== count($codes)) {
            throw new RuntimeException('Catalogue changed or no longer satisfies the approved package definition. No changes made.');
        }
        $lockedBase = array_sum(array_map(static fn(array $test): float => (float) $test['price'], $lockedTests));
        $lockedPrice = round($lockedBase * 0.90, 2);
        $lockedTurnaround = max(array_map(static fn(array $test): int => (int) $test['report_turnaround_hours'], $lockedTests));
        $lockedHomeCollection = !in_array(0, array_map(static fn(array $test): int => (int) $test['home_collection_available'], $lockedTests), true);
        if (abs($lockedPrice - $packagePrice) >= 0.01
            || $lockedTurnaround !== $turnaroundHours
            || (int) $lockedHomeCollection !== (int) $homeCollection) {
            throw new RuntimeException('Catalogue values changed after dry-run calculation. Re-run dry-run; no changes made.');
        }

        // Repeat the slug check in the transaction; the unique index is the final
        // concurrency guard if two authorized apply processes race.
        $existing = Database::fetchOne(
            'SELECT id FROM test_packages WHERE slug = ? FOR UPDATE',
            [$packageSlug]
        );
        if ($existing !== null) {
            throw new RuntimeException('A package with this slug already exists. No changes made.');
        }

        $lockedTestIds = array_map(static fn(array $test): int => (int) $test['id'], $lockedTests);
        $packageId = Database::insert(
            'INSERT INTO test_packages
             (name, slug, description, price, report_turnaround_hours, home_collection_available, is_popular, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, 0, \'active\', NOW(), NOW())',
            [$packageName, $packageSlug, $packageDescription, $lockedPrice, $lockedTurnaround, $lockedHomeCollection ? 1 : 0]
        );
        foreach ($lockedTestIds as $testId) {
            Database::insert(
                'INSERT INTO test_package_items (package_id, test_id, created_at) VALUES (?, ?, NOW())',
                [$packageId, $testId]
            );
        }
        return true;
    });
} catch (RuntimeException $error) {
    failSeed($error->getMessage());
} catch (Throwable $error) {
    failSeed('Database apply failed and was rolled back. Review server-side logs.');
}

echo $inserted ? "Package inserted successfully.\n" : "No changes required.\n";
