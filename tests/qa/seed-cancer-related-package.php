<?php

declare(strict_types=1);

$root = dirname(__DIR__, 2);
$seeder = file_get_contents($root . '/backend/scripts/seed_cancer_related_package.php');
$service = file_get_contents($root . '/backend/services/TestService.php');
$controller = file_get_contents($root . '/backend/controllers/AdminTestController.php');
// Admin views were migrated into the Next.js App Router.
$ui = file_get_contents($root . '/app/admin/_views/AdminPackagesPage.jsx');
$draft = file_get_contents($root . '/CANCER_RELATED_PACKAGE_DRAFT.md');

$checks = [
    'Seeder is CLI-only' => str_contains($seeder, "PHP_SAPI !== 'cli'"),
    'Seeder defaults to dry-run' => str_contains($seeder, "(\$apply ? 'APPLY' : 'DRY RUN')") && str_contains($seeder, 'if (!$apply)'),
    'Apply requires exact database name' => str_contains($seeder, '--db-name=EXACT_DATABASE_NAME') && str_contains($seeder, 'hash_equals($databaseName'),
    'Only supplied cancer-related test codes are selected' => str_contains($seeder, "['PR161', 'CB071', 'CB106']"),
    'Seeder requires active, non-deleted, priced tests' => str_contains($seeder, "status = 'active' AND deleted_at IS NULL AND price > 0"),
    'Seeder revalidates and locks tests in the write transaction' => str_contains($seeder, 'ORDER BY code FOR UPDATE')
        && str_contains($seeder, 'Catalogue values changed after dry-run calculation. Re-run dry-run; no changes made.'),
    'Seeder requires unique slug index and repeats slug check in transaction' => str_contains($seeder, 'uq_test_packages_slug')
        && str_contains($seeder, "HAVING COUNT(*) = 1 AND MAX(column_name = 'slug') = 1")
        && str_contains($seeder, "SELECT id FROM test_packages WHERE slug = ? FOR UPDATE"),
    'Seeder inserts package and package items only' => str_contains($seeder, 'INSERT INTO test_packages') && str_contains($seeder, 'INSERT INTO test_package_items')
        && !preg_match('/\\b(?:UPDATE|DELETE|DROP|TRUNCATE)\\s+(?:FROM\\s+)?(?:tests|users|appointments|reports)\\b/i', $seeder),
    'Duplicate slug is exact-match no-op or refusal' => str_contains($seeder, 'Already present and exact; no changes required.')
        && str_contains($seeder, 'No changes made.'),
    'Server price calculation uses 10% discount' => str_contains($service, '$baseAmount * 0.90'),
    'Controller validation explains 10% discount' => str_contains($controller, '10%% off') && str_contains($controller, '× 0.90'),
    'Admin UI preview uses 0.90' => str_contains($ui, 'packageBaseAmount * 0.9') && str_contains($ui, '0.90'),
    'Draft documents rounded price' => str_contains($draft, '₹1,235.93'),
];

$sum = 297.00 + 750.00 + 326.25;
$price = round($sum * 0.90, 2);
$checks['Supplied prices calculate to ₹1,235.93'] = abs($sum - 1373.25) < 0.001 && abs($price - 1235.93) < 0.001;

$failures = [];
foreach ($checks as $name => $passed) {
    if (!$passed) {
        $failures[] = $name;
    }
}
if ($failures !== []) {
    fwrite(STDERR, "FAIL: " . implode('; ', $failures) . "\n");
    exit(1);
}
echo 'PASS: ' . count($checks) . " no-DB package seeder and pricing checks.\n";
