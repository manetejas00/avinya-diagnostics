<?php

declare(strict_types=1);

/**
 * Import the Suburban Diagnostics price list (database/data/suburban_price_list_2023.csv).
 *
 *   php backend/scripts/import_price_list.php            # validate + write SQL migration
 *   php backend/scripts/import_price_list.php --apply    # also apply to the configured database
 *   php backend/scripts/import_price_list.php --dry-run  # validate only
 *
 * Prices come from the printed sheet: Standard Price -> standard_amount, Net Amount -> net_amount.
 * Selling price is Net Amount x 1.50 (default 50% markup, 33.33% gross margin).
 */

require __DIR__ . '/../config/bootstrap.php';

$options = $argv ?? [];
$apply = in_array('--apply', $options, true);
$dryRun = in_array('--dry-run', $options, true);
$csvPath = BASE_PATH . '/../database/data/suburban_price_list_2023.csv';
$sqlPath = BASE_PATH . '/../database/migrations/2026_12_25_007_price_list_import.sql';
$migrationName = '2026_12_25_007_price_list_import.sql';

if (!is_file($csvPath)) {
    fwrite(STDERR, "CSV not found: {$csvPath}\n");
    exit(1);
}

$handle = fopen($csvPath, 'r');
if ($handle === false) {
    fwrite(STDERR, "Could not open CSV\n");
    exit(1);
}

$headers = fgetcsv($handle, 0, ',', '"', '');
$rows = [];
$errors = [];
$seenCodes = [];
$line = 1;

while (($data = fgetcsv($handle, 0, ',', '"', '')) !== false) {
    $line++;
    if ($data === [null] || $data === []) {
        continue;
    }
    if (count($data) !== count($headers)) {
        $errors[] = "Line {$line}: expected " . count($headers) . ' columns, got ' . count($data);
        continue;
    }
    $row = array_combine($headers, array_map(static fn ($v) => trim((string) $v), $data));

    $code = strtoupper($row['test_code']);
    if (!preg_match('/^[A-Z0-9_-]{2,40}$/', $code)) {
        $errors[] = "Line {$line}: invalid test code '{$row['test_code']}'";
        continue;
    }
    if (isset($seenCodes[$code])) {
        $errors[] = "Line {$line}: duplicate test code '{$code}'";
        continue;
    }
    $seenCodes[$code] = true;

    $standard = PricingService::toMoney($row['standard_amount']);
    $discount = PricingService::toMoney($row['sheet_discount_amount']);
    $net = PricingService::toMoney($row['net_amount']);
    $pct = PricingService::toPercent($row['sheet_discount_percent']);
    if ($standard === null || $discount === null || $net === null || $pct === null) {
        $errors[] = "Line {$line} ({$code}): missing numeric amount";
        continue;
    }
    if (abs($standard - ($discount + $net)) > 0.01) {
        $errors[] = sprintf('Line %d (%s): standard %.2f != discount %.2f + net %.2f', $line, $code, $standard, $discount, $net);
        continue;
    }
    $expectedDiscount = $standard * $pct / 100;
    if (abs($discount - $expectedDiscount) > max(1.0, $standard * 0.01)) {
        $errors[] = sprintf('Line %d (%s): sheet discount %.2f does not match %s%% of %.2f', $line, $code, $discount, $pct, $standard);
        continue;
    }

    $computed = PricingService::compute([
        'net_amount' => $net,
        'standard_amount' => $standard,
        'markup_percent' => PricingService::DEFAULT_MARKUP_PERCENT,
    ]);
    if ($computed['pricing_status'] !== 'valid') {
        $errors[] = "Line {$line} ({$code}): computed pricing is not valid at 50% markup";
        continue;
    }

    $row['code'] = $code;
    $row['computed'] = $computed;
    $rows[] = $row;
}
fclose($handle);

if ($errors !== []) {
    fwrite(STDERR, "Validation failed:\n - " . implode("\n - ", $errors) . "\n");
    exit(1);
}

echo "Validated " . count($rows) . " price-list rows (markup " . PricingService::DEFAULT_MARKUP_PERCENT . "%).\n";

// Category lookup / slug allocation
$categorySlugs = [
    'Hematology' => 'hematology',
    'Biochemistry' => 'biochemistry',
    'Endocrinology' => 'endocrinology',
    'Serology & Immunology' => 'serology-immunology',
    'Urine Analysis' => 'urine-analysis',
    'Microbiology & Culture' => 'microbiology-culture',
    'Molecular Diagnostics' => 'molecular-diagnostics',
    'Histopathology & Cytology' => 'histopathology-cytology',
];

$existingCategories = [];
foreach (Database::fetchAll('SELECT id, name, slug, sort_order FROM test_categories') as $cat) {
    $existingCategories[$cat['name']] = $cat;
}
$maxSort = 0;
foreach ($existingCategories as $cat) {
    $maxSort = max($maxSort, (int) $cat['sort_order']);
}

$newCategories = [];
foreach ($rows as $row) {
    $name = $row['category'];
    if (!isset($existingCategories[$name]) && !isset($newCategories[$name])) {
        $maxSort++;
        $newCategories[$name] = [
            'name' => $name,
            'slug' => $categorySlugs[$name] ?? TestService::slugify($name),
            'sort_order' => $maxSort,
        ];
    }
}

$q = static fn (string $value): string => "'" . str_replace(["\\", "'"], ["\\\\", "''"], $value) . "'";
$money = static fn (?float $value): string => $value === null ? 'NULL' : number_format($value, 2, '.', '');

$sql = [];
$sql[] = '-- ' . $migrationName;
$sql[] = '-- Imported from database/data/suburban_price_list_2023.csv (Suburban Diagnostics price list, 01 May 2023).';
$sql[] = '-- Standard Price -> standard_amount, Net Amount -> net_amount, selling = net x 1.50 (default 50% markup).';
$sql[] = '-- Row 56 (CB234 Vitamin B12) is excluded: its price columns are blank on the printed sheet.';
$sql[] = '-- Category / sample type / turnaround hours are derived (not printed on the sheet) and editable in admin.';
$sql[] = '';
$sql[] = 'SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;';
$sql[] = '';

if ($newCategories !== []) {
    $sql[] = '-- New test categories for the imported price list';
    foreach ($newCategories as $cat) {
        $sql[] = sprintf(
            "INSERT IGNORE INTO test_categories (name, slug, description, status, sort_order, created_at, updated_at) VALUES (%s, %s, NULL, 'active', %d, NOW(), NOW());",
            $q($cat['name']),
            $q($cat['slug']),
            $cat['sort_order']
        );
    }
    $sql[] = '';
}

$sql[] = '-- Tests (upsert by unique test code; existing tests with other codes are not touched)';
foreach ($rows as $row) {
    $c = $row['computed'];
    $sql[] = sprintf(
        "INSERT INTO tests (category_id, code, name, description, sample_type, preparation_instructions, report_turnaround_hours, price, net_amount, standard_amount, markup_percent, profit_amount, profit_margin_percent, discount_amount, discount_percent, pricing_status, home_collection_available, is_popular, status, created_at, updated_at)\n"
        . "VALUES ((SELECT id FROM test_categories WHERE name = %s), %s, %s, NULL, %s, NULL, %d, %s, %s, %s, %s, %s, %s, %s, %s, %s, %d, 0, 'active', NOW(), NOW())\n"
        . "ON DUPLICATE KEY UPDATE category_id = VALUES(category_id), name = VALUES(name), sample_type = VALUES(sample_type), report_turnaround_hours = VALUES(report_turnaround_hours), price = VALUES(price), net_amount = VALUES(net_amount), standard_amount = VALUES(standard_amount), markup_percent = VALUES(markup_percent), profit_amount = VALUES(profit_amount), profit_margin_percent = VALUES(profit_margin_percent), discount_amount = VALUES(discount_amount), discount_percent = VALUES(discount_percent), pricing_status = VALUES(pricing_status), home_collection_available = VALUES(home_collection_available), status = 'active', deleted_at = NULL, updated_at = NOW();",
        $q($row['category']),
        $q($row['code']),
        $q($row['test_name']),
        $q($row['sample_type']),
        (int) $row['report_turnaround_hours'],
        $money($c['selling_amount']),
        $money($c['net_amount']),
        $money($c['standard_amount']),
        $money($c['markup_percent']),
        $money($c['profit_amount']),
        $money($c['profit_margin_percent']),
        $money($c['discount_amount']),
        $money($c['discount_percent']),
        $q($c['pricing_status']),
        (int) $row['home_collection_available']
    );
}
$sql[] = '';
$sql[] = "INSERT IGNORE INTO schema_migrations (filename) VALUES ('{$migrationName}');";
$sql[] = '';

$sqlText = implode("\n", $sql);

if (!$dryRun) {
    file_put_contents($sqlPath, $sqlText);
    echo "Wrote migration: " . realpath($sqlPath) . "\n";
}

if ($apply) {
    $pdo = Database::pdo();
    $pdo->exec($sqlText);
    echo "Applied to database " . config('db.name') . ".\n";
}

$counts = [0 => 0];
foreach ($rows as $row) {
    $counts[$row['computed']['pricing_status']] = ($counts[$row['computed']['pricing_status']] ?? 0);
}
echo "Imported rows: " . count($rows) . " · new categories: " . count($newCategories) . "\n";
echo "All imported tests: status valid, margin " . number_format(array_values(array_unique(array_column(array_column($rows, 'computed'), 'profit_margin_percent')))[0] ?? 0, 2) . "%\n";
