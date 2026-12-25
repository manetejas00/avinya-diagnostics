<?php

declare(strict_types=1);

/**
 * Dependency-free automated checks for the bulk test import feature.
 * Pure checks (no database writes). Run: php backend/scripts/qa_import_test.php
 */

require __DIR__ . '/../config/bootstrap.php';

$passed = 0;
$failed = 0;

function check(string $label, bool $condition, string $detail = ''): void
{
    global $passed, $failed;
    if ($condition) {
        $passed++;
        echo "  PASS  {$label}\n";
    } else {
        $failed++;
        echo "  FAIL  {$label}" . ($detail !== '' ? " — {$detail}" : '') . "\n";
    }
}

function rowCells(array $mapping, array $values): array
{
    $cells = [];
    foreach ($mapping as $field => $idx) {
        if ($idx !== null && array_key_exists($field, $values)) {
            $cells[$idx] = (string) $values[$field];
        }
    }
    return $cells;
}

function evaluateOne(array $values, array $context, array $extraRows = []): array
{
    $headers = TestImportService::TEMPLATE_HEADERS;
    $mapping = TestImportService::suggestMapping($headers);
    $sheetRows = [['row' => 2, 'cells' => rowCells($mapping, $values)]];
    foreach ($extraRows as $i => $extra) {
        $sheetRows[] = ['row' => 3 + $i, 'cells' => rowCells($mapping, $extra)];
    }
    $parsed = ['sheet_rows' => $sheetRows];
    return TestImportService::evaluateRows($parsed, $mapping, $context);
}

$context = [
    'by_code' => [
        'CB076' => ['id' => 11, 'code' => 'CB076', 'name' => 'Anti CCP Antibody', 'status' => 'active'],
        'PR130' => ['id' => 37, 'code' => 'PR130', 'name' => 'Lipid Profile', 'status' => 'active'],
    ],
    'by_name' => [
        'anti ccp antibody' => ['id' => 11, 'code' => 'CB076', 'name' => 'Anti CCP Antibody', 'status' => 'active'],
        'lipid profile' => ['id' => 37, 'code' => 'PR130', 'name' => 'Lipid Profile', 'status' => 'active'],
    ],
    'by_id' => [],
    'categories' => ['biochemistry' => 2, 'serology immunology' => 4],
    'max_sort_order' => 8,
    'existing_codes' => ['CB076' => true, 'PR130' => true],
];

echo "1. Spreadsheet helpers\n";

$csv = "\xEF\xBB\xBFTest Name,Test Code,Net Amount\r\n\"Anti CCP, Special\",NEW-1,100.50\r\nPlain,NEW-2,200\r\n";
$rows = TestImportService::parseCsvContent($csv);
check('CSV: BOM stripped, 3 rows parsed', count($rows) === 3 && $rows[0][0] === 'Test Name' && $rows[1][0] === 'Anti CCP, Special' && $rows[1][2] === '100.50');
$semi = TestImportService::parseCsvContent("Test Name;Test Code\nA;B\n");
check('CSV: semicolon delimiter detected', $semi[1] === ['A', 'B']);

$built = XlsxWriter::build([
    ['name' => 'Tests', 'rows' => [['Test Name', 'Net Amount', 'Notes'], ['Anti CCP (β) & "special" <x>', '100.50', "line1\nline2"]]],
    ['name' => 'Instructions', 'rows' => [['Guidance'], ['hello']]],
]);
$tmp = tempnam(sys_get_temp_dir(), 'qa_xlsx_') . '.xlsx';
file_put_contents($tmp, $built);
$read = XlsxReader::readFile($tmp);
$zipCheck = new ZipArchive();
$zipOpen = $zipCheck->open($tmp);
$hasInstructions = $zipOpen === true && $zipCheck->locateName('xl/worksheets/sheet2.xml') !== false;
if ($zipOpen === true) {
    $zipCheck->close();
}
@unlink($tmp);
check('XLSX writer → reader round-trip (headers + unicode/quotes)', ($read[0] ?? []) === ['Test Name', 'Net Amount', 'Notes'] && ($read[1] ?? [])[0] === 'Anti CCP (β) & "special" <x>' && ($read[1] ?? [])[1] === '100.50');
check('XLSX writer includes second (Instructions) sheet', $hasInstructions);
check('XLSX reader column helpers', XlsxReader::columnLettersToIndex('A') === 0 && XlsxReader::columnLettersToIndex('AA') === 26 && XlsxReader::columnIndexToLetters(27) === 'AB');

$tplCsv = TestImportService::template('csv');
$tplCsvRows = TestImportService::parseCsvContent($tplCsv['content']);
check('CSV template: header row matches TEMPLATE_HEADERS', $tplCsvRows[0] === TestImportService::TEMPLATE_HEADERS);
check('CSV template: example row clearly marked [EXAMPLE]', str_starts_with($tplCsvRows[1][0], '[EXAMPLE]'));
$tplXlsx = TestImportService::template('xlsx');
$tmp2 = tempnam(sys_get_temp_dir(), 'qa_tpl_') . '.xlsx';
file_put_contents($tmp2, $tplXlsx['content']);
$tplRead = XlsxReader::readFile($tmp2);
@unlink($tmp2);
check('XLSX template: sheet 1 headers + marked example row', $tplRead[0] === TestImportService::TEMPLATE_HEADERS && str_starts_with($tplRead[1][0], '[EXAMPLE]'));

echo "\n2. Header mapping\n";
$mapping = TestImportService::suggestMapping(TestImportService::TEMPLATE_HEADERS);
check('Template headers map every field', count(array_filter($mapping, static fn ($v) => $v !== null)) === count(TestImportService::FIELD_DEFS) && $mapping['name'] === 0 && $mapping['net_amount'] === 4 && $mapping['sample_requirements'] === 11);
$alt = TestImportService::suggestMapping(['test name', 'Code', 'Lab Cost', 'Standard Price', 'Markup', 'TAT', 'Home Collection', 'Active/Inactive']);
check('Alternate headers mapped by alias (name/code/net/standard/markup/turnaround/home collection)', $alt['name'] === 0 && $alt['code'] === 1 && $alt['net_amount'] === 2 && $alt['standard_amount'] === 3 && $alt['markup_percent'] === 4 && $alt['report_turnaround_hours'] === 5 && $alt['home_collection_available'] === 6 && $alt['status'] === null);
check('Mapping normalisation is case/spacing insensitive', TestImportService::normalizeHeader('  Test  NAME ') === 'testname' && TestImportService::normalizeName('  Anti–CCP   Antibody! ') === 'anti ccp antibody');

echo "\n3. Row validation & pricing\n";

$base = ['name' => 'New Oligo Test', 'code' => 'NEW-100', 'category' => 'Biochemistry', 'description' => 'A real test row', 'net_amount' => '100', 'standard_amount' => '250', 'markup_percent' => '50', 'sample_type' => 'Blood (serum)', 'sample_requirements' => '2 mL SST', 'preparation_instructions' => 'Fasting 8 hours', 'report_turnaround_hours' => '24', 'home_collection_available' => 'Yes', 'status' => 'Active'];

$ev = evaluateOne($base, $context);
$r = $ev['rows'][0] ?? null;
check('Valid row → classification valid, active, 150 / 100 / 40% / 50 / 33.33%', $r !== null && $r['classification'] === 'valid' && $r['effective_status'] === 'active' && abs($r['selling_amount'] - 150.0) < 0.005 && abs($r['discount_amount'] - 100.0) < 0.005 && abs($r['discount_percent'] - 40.0) < 0.005 && abs($r['profit_amount'] - 50.0) < 0.005 && abs($r['profit_margin_percent'] - 33.33) < 0.005 && $r['pricing_status'] === 'valid', json_encode($r['errors'] ?? []));

$noNet = $base;
$noNet['net_amount'] = '';
$noNet['code'] = 'NEW-101';
$ev = evaluateOne($noNet, $context);
$r = $ev['rows'][0] ?? null;
check('Missing Net Amount → review draft, incomplete, price 0, no discount, inactive', $r !== null && $r['classification'] === 'review' && $r['effective_status'] === 'inactive' && $r['missing_net'] === true && $r['pricing_status'] === 'incomplete' && $r['selling_amount'] == 0.0 && $r['discount_amount'] === null && $r['discount_percent'] === null && count($r['errors']) === 0, json_encode($r['errors'] ?? []));

$noStd = $base;
$noStd['standard_amount'] = '';
$noStd['code'] = 'NEW-102';
$ev = evaluateOne($noStd, $context);
$r = $ev['rows'][0] ?? null;
check('Missing Standard Amount → review draft, selling 150, no discount, inactive', $r !== null && $r['classification'] === 'review' && $r['missing_standard'] === true && $r['missing_net'] === false && abs($r['selling_amount'] - 150.0) < 0.005 && $r['discount_amount'] === null && abs($r['profit_margin_percent'] - 33.33) < 0.005 && $r['effective_status'] === 'inactive' && $r['pricing_status'] === 'valid');

$lowMargin = $base;
$lowMargin['markup_percent'] = '20';
$lowMargin['code'] = 'NEW-103';
$ev = evaluateOne($lowMargin, $context);
$r = $ev['rows'][0] ?? null;
check('Markup 20% (16.67% margin) → invalid, below_minimum_margin flagged, error message', $r !== null && $r['classification'] === 'invalid' && $r['below_minimum_margin'] === true && $r['pricing_status'] === 'below_minimum_margin' && !empty(array_filter($r['errors'], static fn ($e) => str_contains($e, 'below the minimum 20%'))));

$boundary = $base;
$boundary['markup_percent'] = '25';
$boundary['code'] = 'NEW-104';
$ev = evaluateOne($boundary, $context);
$r = $ev['rows'][0] ?? null;
check('Markup 25% (exactly 20% margin) → valid', $r !== null && $r['classification'] === 'valid' && abs($r['profit_margin_percent'] - 20.0) < 0.005 && abs($r['selling_amount'] - 125.0) < 0.005);

$negative = $base;
$negative['net_amount'] = '-5';
$negative['code'] = 'NEW-105';
$ev = evaluateOne($negative, $context);
check('Negative Net Amount → invalid', ($ev['rows'][0]['classification'] ?? '') === 'invalid' && !empty(array_filter($ev['rows'][0]['errors'], static fn ($e) => str_contains($e, 'cannot be negative'))));

$nonNumeric = $base;
$nonNumeric['net_amount'] = 'abc';
$nonNumeric['code'] = 'NEW-106';
$ev = evaluateOne($nonNumeric, $context);
check('Non-numeric Net Amount → invalid', ($ev['rows'][0]['classification'] ?? '') === 'invalid');

$currency = $base;
$currency['net_amount'] = '₹1,000.00';
$currency['standard_amount'] = '₹2,000.00';
$currency['code'] = 'NEW-107';
$ev = evaluateOne($currency, $context);
$r = $ev['rows'][0] ?? null;
check('Currency-formatted amounts parsed (₹1,000 / ₹2,000 → 1500 / 25% discount)', $r !== null && $r['classification'] === 'valid' && abs($r['net_amount'] - 1000.0) < 0.005 && abs($r['selling_amount'] - 1500.0) < 0.005 && abs($r['discount_percent'] - 25.0) < 0.005);

$special = $base;
$special['name'] = 'Anti–CCP (β) "special" & <tags> 100% Test';
$special['code'] = 'NEW-108';
$ev = evaluateOne($special, $context);
$r = $ev['rows'][0] ?? null;
check('Special characters in Test Name preserved', $r !== null && $r['classification'] === 'valid' && $r['name'] === 'Anti–CCP (β) "special" & <tags> 100% Test');

$blankName = $base;
$blankName['name'] = '';
$blankName['code'] = 'NEW-109';
$ev = evaluateOne($blankName, $context);
check('Blank Test Name → invalid', ($ev['rows'][0]['classification'] ?? '') === 'invalid');

$uploaded = $base;
$uploaded['code'] = 'NEW-110';
$uploaded['selling_amount'] = '200';
$uploaded['discount_amount'] = '50';
$ev = evaluateOne($uploaded, $context);
$r = $ev['rows'][0] ?? null;
check('Uploaded Selling/Discount not trusted → calculated 150/100 used + mismatch warnings', $r !== null && abs($r['selling_amount'] - 150.0) < 0.005 && abs($r['discount_amount'] - 100.0) < 0.005 && count(array_filter($r['warnings'], static fn ($w) => str_contains($w, 'does not match the calculated'))) >= 2);

$hc = $base;
$hc['code'] = 'NEW-111';
$hc['home_collection_available'] = 'No';
$hc['report_turnaround_hours'] = '2 days';
$hc['status'] = 'Inactive';
$ev = evaluateOne($hc, $context);
$r = $ev['rows'][0] ?? null;
check('Home Collection No → 0, "2 days" → 48h, Status Inactive honoured', $r !== null && $r['home_collection_available'] === 0 && $r['report_turnaround_hours'] === 48 && $r['effective_status'] === 'inactive' && $r['classification'] === 'valid');

$hours = $base;
$hours['code'] = 'NEW-112';
$hours['report_turnaround_hours'] = '72 hours';
$ev = evaluateOne($hours, $context);
check('Report Time "72 hours" → 72', ($ev['rows'][0]['report_turnaround_hours'] ?? 0) === 72);

$badTime = $base;
$badTime['code'] = 'NEW-113';
$badTime['report_turnaround_hours'] = 'soon';
$ev = evaluateOne($badTime, $context);
check('Invalid Report Time → invalid', ($ev['rows'][0]['classification'] ?? '') === 'invalid');

$badStatus = $base;
$badStatus['code'] = 'NEW-114';
$badStatus['status'] = 'pending';
$ev = evaluateOne($badStatus, $context);
check('Invalid Status → invalid', ($ev['rows'][0]['classification'] ?? '') === 'invalid');

$noCode = $base;
$noCode['code'] = '';
$ev = evaluateOne($noCode, $context);
$r = $ev['rows'][0] ?? null;
check('Missing Test Code → generated IMP-… code with warning', $r !== null && $r['classification'] === 'valid' && str_starts_with($r['code'], 'IMP-') && $r['code_generated'] === true && !empty(array_filter($r['warnings'], static fn ($w) => str_contains($w, 'generated code'))));

$newCat = $base;
$newCat['code'] = 'NEW-115';
$newCat['category'] = 'Special Immunology';
$ev = evaluateOne($newCat, $context);
check('Unknown Category → new-category note, still valid', ($ev['rows'][0]['classification'] ?? '') === 'valid' && !empty(array_filter($ev['rows'][0]['warnings'], static fn ($w) => str_contains($w, 'New category'))));

echo "\n4. Duplicate detection\n";

$dupCode = $base;
$dupCode['code'] = 'CB076';
$dupCode['name'] = 'Totally Different Name';
$ev = evaluateOne($dupCode, $context);
$r = $ev['rows'][0] ?? null;
check('Duplicate Test Code → duplicate (code match CB076)', $r !== null && $r['classification'] === 'duplicate' && ($r['duplicate']['match'] ?? '') === 'code' && $r['duplicate']['existing_id'] === 11);

$dupName = $base;
$dupName['code'] = 'NEW-116';
$dupName['name'] = '  ANTI   ccp antibody!! ';
$ev = evaluateOne($dupName, $context);
$r = $ev['rows'][0] ?? null;
check('Duplicate normalised Test Name → duplicate (name match CB076)', $r !== null && $r['classification'] === 'duplicate' && ($r['duplicate']['match'] ?? '') === 'name' && $r['duplicate']['existing_code'] === 'CB076');

$ev = evaluateOne(['name' => 'First Copy', 'code' => 'DUP-1', 'category' => 'Biochemistry', 'net_amount' => '100', 'standard_amount' => '250', 'sample_type' => 'Blood (serum)'], $context, [
    ['name' => 'Second Copy', 'code' => 'DUP-1', 'category' => 'Biochemistry', 'net_amount' => '100', 'standard_amount' => '250', 'sample_type' => 'Blood (serum)'],
]);
check('In-file duplicate code → second row duplicate (in_file, row 2)', ($ev['rows'][0]['classification'] ?? '') === 'valid' && ($ev['rows'][1]['classification'] ?? '') === 'duplicate' && ($ev['rows'][1]['duplicate']['match'] ?? '') === 'in_file' && ($ev['rows'][1]['duplicate']['row'] ?? 0) === 2);

$ev = evaluateOne(['name' => '[EXAMPLE] Sample Test — DO NOT IMPORT', 'code' => 'EX-001', 'category' => 'Biochemistry', 'net_amount' => '100', 'standard_amount' => '250', 'sample_type' => 'Blood (serum)'], $context);
check('[EXAMPLE] row is ignored (not imported, counted separately)', count($ev['rows']) === 0 && $ev['example_rows_ignored'] === 1);

echo "\n5. Duplicate actions & summary\n";

$headers = TestImportService::TEMPLATE_HEADERS;
$map = TestImportService::suggestMapping($headers);
$dupValues = ['name' => 'Duplicate Of Existing', 'code' => 'CB076', 'category' => 'Serology & Immunology', 'net_amount' => '540', 'standard_amount' => '1470', 'markup_percent' => '50', 'sample_type' => 'Blood (serum)', 'status' => 'Active'];
$validValues = ['name' => 'Brand New Test', 'code' => 'NEW-200', 'category' => 'Biochemistry', 'net_amount' => '100', 'standard_amount' => '250', 'sample_type' => 'Blood (serum)'];
$invalidValues = ['name' => 'Too Low Margin', 'code' => 'NEW-201', 'category' => 'Biochemistry', 'net_amount' => '100', 'standard_amount' => '250', 'markup_percent' => '10', 'sample_type' => 'Blood (serum)'];
$parsed = ['sheet_rows' => [
    ['row' => 2, 'cells' => rowCells($map, $validValues)],
    ['row' => 3, 'cells' => rowCells($map, $dupValues)],
    ['row' => 4, 'cells' => rowCells($map, $invalidValues)],
]];
$ev = TestImportService::evaluateRows($parsed, $map, $context);

$resolved = TestImportService::resolveActions($ev['rows'], ['strategy' => 'skip', 'update_fields' => [], 'confirm_pricing_update' => false, 'confirm_new_duplicates' => false, 'row_actions' => []], $context, $ev['example_rows_ignored']);
$s = $resolved['summary'];
check('Summary counts (3 rows: 1 valid, 1 duplicate, 1 invalid; ready 1)', $s['total_uploaded'] === 3 && $s['valid_new'] === 1 && $s['existing_duplicates'] === 1 && $s['invalid_records'] === 1 && $s['below_minimum_margin'] === 1 && $s['duplicates_skip'] === 1 && $s['ready_to_import'] === 1 && $s['error_rows'] === 1);
check('Strategy skip → duplicate resolved skip, valid → create', ($resolved['rows'][0]['resolved_action'] ?? '') === 'create' && ($resolved['rows'][1]['resolved_action'] ?? '') === 'skip' && ($resolved['rows'][2]['resolved_action'] ?? '') === 'invalid');

try {
    TestImportService::resolveActions($ev['rows'], ['strategy' => 'update', 'update_fields' => [], 'confirm_pricing_update' => false, 'confirm_new_duplicates' => false, 'row_actions' => []], $context);
    check('Update strategy without fields → rejected (422)', false);
} catch (HttpException $e) {
    check('Update strategy without fields → rejected (422)', $e->getStatusCode() === 422);
}

try {
    TestImportService::resolveActions($ev['rows'], ['strategy' => 'update', 'update_fields' => ['net_amount'], 'confirm_pricing_update' => false, 'confirm_new_duplicates' => false, 'row_actions' => []], $context);
    check('Pricing update without confirmation → rejected (422)', false);
} catch (HttpException $e) {
    check('Pricing update without confirmation → rejected (422)', $e->getStatusCode() === 422);
}

$upd = TestImportService::resolveActions($ev['rows'], ['strategy' => 'update', 'update_fields' => ['description', 'net_amount'], 'confirm_pricing_update' => true, 'confirm_new_duplicates' => false, 'row_actions' => []], $context, 0);
check('Update strategy with approved fields + pricing confirmation → duplicate resolved update', ($upd['rows'][1]['resolved_action'] ?? '') === 'update' && $upd['summary']['duplicates_update'] === 1 && $upd['summary']['ready_to_import'] === 2);

try {
    TestImportService::resolveActions($ev['rows'], ['strategy' => 'new', 'update_fields' => [], 'confirm_pricing_update' => false, 'confirm_new_duplicates' => false, 'row_actions' => []], $context);
    check('Import-as-new without confirmation → rejected (422)', false);
} catch (HttpException $e) {
    check('Import-as-new without confirmation → rejected (422)', $e->getStatusCode() === 422);
}

$asNew = TestImportService::resolveActions($ev['rows'], ['strategy' => 'new', 'update_fields' => [], 'confirm_pricing_update' => false, 'confirm_new_duplicates' => true, 'row_actions' => []], $context, 0);
check('Import-as-new with confirmation → duplicate gets suffixed code CB076-2, counted duplicates_new', ($asNew['rows'][1]['resolved_action'] ?? '') === 'create_new' && ($asNew['rows'][1]['final_code'] ?? '') === 'CB076-2' && $asNew['summary']['duplicates_new'] === 1 && $asNew['summary']['ready_to_import'] === 2);

$perRow = TestImportService::resolveActions($ev['rows'], ['strategy' => 'skip', 'update_fields' => ['description'], 'confirm_pricing_update' => false, 'confirm_new_duplicates' => false, 'row_actions' => ['3' => 'new']], $context, 0);
check('Per-row "import as new" override resolved for the duplicate row', ($perRow['rows'][1]['resolved_action'] ?? '') === 'create_new' && $perRow['summary']['duplicates_new'] === 1 && $perRow['summary']['duplicates_skip'] === 0);

echo "\n6. Pricing edge\n";
$c = PricingService::compute(['net_amount' => null, 'standard_amount' => 250]);
check('Incomplete (no net) with standard → discount stays null (no misleading 100% discount)', $c['selling_amount'] == 0.0 && $c['discount_amount'] === null && $c['discount_percent'] === null && $c['pricing_status'] === 'incomplete');

echo "\n{$passed} passed, {$failed} failed\n";
exit($failed === 0 ? 0 : 1);
