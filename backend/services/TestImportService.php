<?php

declare(strict_types=1);

/**
 * Bulk diagnostic test import (CSV / XLSX).
 *
 * - Reuses PricingService for every pricing calculation and margin rule.
 * - Never trusts uploaded selling/discount values: they are recalculated server-side.
 * - Read-only preview (no DB writes) followed by an explicit confirm import that
 *   records an import history row, audit log and downloadable error report.
 * - Insert/update rows go through TestService::adminTestCreate/adminTestUpdate so
 *   existing catalogue rules and pricing validation stay the single source of truth.
 */
class TestImportService
{
    public const MAX_FILE_BYTES = 5242880; // 5 MB
    public const MAX_ROWS = 5000;
    private const BATCH_SIZE = 100; // rows processed in batches of this size (transaction per row)
    public const MAX_ERROR_REPORT_ROWS = 200; // inline response cap (full report downloadable)
    public const DEFAULT_CATEGORY = 'Uncategorized';
    public const DEFAULT_SAMPLE_TYPE = 'To be confirmed';
    public const EXAMPLE_PREFIX = '[EXAMPLE]';

    public const FIELD_DEFS = [
        'name' => ['label' => 'Test Name', 'required' => true, 'calculated' => false, 'aliases' => ['test name', 'name', 'test', 'testname', 'test title']],
        'code' => ['label' => 'Test Code', 'required' => false, 'calculated' => false, 'aliases' => ['test code', 'code', 'testcode', 'test id']],
        'category' => ['label' => 'Category', 'required' => false, 'calculated' => false, 'aliases' => ['category', 'test category', 'category name', 'group']],
        'description' => ['label' => 'Description', 'required' => false, 'calculated' => false, 'aliases' => ['description', 'test description', 'details']],
        'net_amount' => ['label' => 'Net Amount', 'required' => false, 'calculated' => false, 'aliases' => ['net amount', 'net', 'net price', 'cost', 'lab cost', 'vendor cost', 'vendor amount']],
        'standard_amount' => ['label' => 'Standard Amount', 'required' => false, 'calculated' => false, 'aliases' => ['standard amount', 'standard price', 'standard', 'market price', 'reference price', 'mrp']],
        'markup_percent' => ['label' => 'Markup %', 'required' => false, 'calculated' => false, 'aliases' => ['markup %', 'markup', 'markup percent', 'markup percentage']],
        'selling_amount' => ['label' => 'Selling Amount', 'required' => false, 'calculated' => true, 'aliases' => ['selling amount', 'selling price', 'selling', 'price']],
        'discount_amount' => ['label' => 'Discount Amount', 'required' => false, 'calculated' => true, 'aliases' => ['discount amount', 'discount amt']],
        'discount_percent' => ['label' => 'Discount %', 'required' => false, 'calculated' => true, 'aliases' => ['discount %', 'discount percent', 'discount percentage']],
        'sample_type' => ['label' => 'Sample Type', 'required' => false, 'calculated' => false, 'aliases' => ['sample type', 'sample', 'specimen', 'specimen type']],
        'sample_requirements' => ['label' => 'Sample Requirements', 'required' => false, 'calculated' => false, 'aliases' => ['sample requirements', 'sample requirement', 'requirements', 'collection notes']],
        'preparation_instructions' => ['label' => 'Preparation Instructions', 'required' => false, 'calculated' => false, 'aliases' => ['preparation instructions', 'preparation', 'instructions', 'fasting instructions', 'patient preparation']],
        'report_turnaround_hours' => ['label' => 'Report Time', 'required' => false, 'calculated' => false, 'aliases' => ['report time', 'report turnaround', 'report turnaround hours', 'turnaround', 'turnaround time', 'turnaround hours', 'tat', 'tat hours']],
        'home_collection_available' => ['label' => 'Home Collection Available', 'required' => false, 'calculated' => false, 'aliases' => ['home collection available', 'home collection', 'home sample collection']],
        'status' => ['label' => 'Status', 'required' => false, 'calculated' => false, 'aliases' => ['status', 'test status']],
    ];

    public const TEMPLATE_HEADERS = [
        'Test Name', 'Test Code', 'Category', 'Description', 'Net Amount', 'Standard Amount', 'Markup %',
        'Selling Amount', 'Discount Amount', 'Discount %', 'Sample Type', 'Sample Requirements',
        'Preparation Instructions', 'Report Time', 'Home Collection Available', 'Status',
    ];

    /** Fields an "Update Existing Tests" import may change. */
    public const UPDATE_FIELDS = [
        'category', 'description', 'net_amount', 'standard_amount', 'markup_percent', 'sample_type',
        'sample_requirements', 'preparation_instructions', 'report_turnaround_hours', 'home_collection_available', 'status',
    ];

    /** Subset of UPDATE_FIELDS that changes existing prices (requires explicit confirmation). */
    public const PRICING_UPDATE_FIELDS = ['net_amount', 'standard_amount', 'markup_percent'];

    private const OUTCOME_LABELS = [
        'invalid' => 'Invalid',
        'skipped' => 'Skipped',
        'failed' => 'Failed',
        'imported_draft' => 'Imported as draft',
        'updated' => 'Updated existing',
        'imported_as_new' => 'Imported as new',
    ];

    // ------------------------------------------------------------------
    // Template download
    // ------------------------------------------------------------------
    public static function template(string $format): array
    {
        $format = strtolower($format);
        if (!in_array($format, ['csv', 'xlsx'], true)) {
            throw new HttpException('Template format must be csv or xlsx.', 422, ['format' => 'Use csv or xlsx.']);
        }

        $example = self::exampleRow();

        if ($format === 'csv') {
            $fh = fopen('php://temp', 'r+');
            if ($fh === false) {
                throw new HttpException('Could not build the template.', 500);
            }
            fwrite($fh, "\xEF\xBB\xBF");
            fputcsv($fh, self::TEMPLATE_HEADERS, ',', '"', '');
            fputcsv($fh, $example, ',', '"', '');
            rewind($fh);
            $content = stream_get_contents($fh);
            fclose($fh);
            return [
                'filename' => 'avinya-test-import-template.csv',
                'mime' => 'text/csv; charset=utf-8',
                'content' => $content === false ? '' : (string) $content,
            ];
        }

        $widths = [34, 14, 22, 34, 14, 16, 10, 14, 14, 12, 22, 30, 30, 12, 14, 10];
        $content = XlsxWriter::build([
            [
                'name' => 'Tests',
                'rows' => [self::TEMPLATE_HEADERS, $example],
                'widths' => $widths,
            ],
            [
                'name' => 'Instructions',
                'rows' => self::instructionRows(),
                'widths' => [26, 12, 95],
            ],
        ]);

        return [
            'filename' => 'avinya-test-import-template.xlsx',
            'mime' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'content' => $content,
        ];
    }

    private static function exampleRow(): array
    {
        return [
            self::EXAMPLE_PREFIX . ' Sample Test — DO NOT IMPORT',
            'EX-001',
            'Biochemistry',
            'Example row only — rows whose Test Name starts with ' . self::EXAMPLE_PREFIX . ' are never imported.',
            '100.00',
            '250.00',
            '50',
            '150.00',
            '100.00',
            '40',
            'Blood (serum)',
            '2 mL serum separator tube (plain)',
            'No special preparation required',
            '24',
            'Yes',
            'Active',
        ];
    }

    private static function instructionRows(): array
    {
        return [
            ['Field', 'Required?', 'Description / Guidance'],
            ['Test Name', 'Required', 'Actual diagnostic test name (max 150 characters). Rows whose Test Name starts with [EXAMPLE] are ignored automatically.'],
            ['Test Code', 'Optional', 'Unique test identifier (letters, numbers, hyphen or underscore; max 40 chars). If empty a code is generated automatically (IMP-…).'],
            ['Category', 'Optional', 'Existing category name, or a new category name (created on import). Blank → "Uncategorized".'],
            ['Description', 'Optional', 'Test description (max 5000 characters).'],
            ['Net Amount', 'Required for publishing', 'Actual laboratory / vendor cost. Used as the basis of pricing. Missing Net Amount → imported as an INCOMPLETE, INACTIVE draft (never published).'],
            ['Standard Amount', 'Optional', 'Reference market price used to calculate the customer discount. Missing → imported as an INACTIVE draft; no discount is calculated.'],
            ['Markup %', 'Optional', 'Default 50%. Selling Amount = Net Amount × (1 + Markup % ÷ 100). A 50% markup produces a 33.33% gross margin.'],
            ['Selling Amount', 'Calculated', 'Recalculated by the system. Any uploaded value is compared and ignored when it differs — calculated price always wins.'],
            ['Discount Amount', 'Calculated', 'Standard Amount − Selling Amount (never negative). Uploaded values are ignored.'],
            ['Discount %', 'Calculated', '(Discount Amount ÷ Standard Amount) × 100. Uploaded values are ignored.'],
            ['Sample Type', 'Optional', 'e.g. Blood (serum), Urine (mid-stream), Sputum. Blank → "To be confirmed".'],
            ['Sample Requirements', 'Optional', 'Required sample details, e.g. tube type and volume (max 2000 characters).'],
            ['Preparation Instructions', 'Optional', 'Fasting or other patient preparation notes (max 5000 characters).'],
            ['Report Time', 'Optional', 'Turnaround in hours (e.g. 24, 48, 72) or text like "48 hours" / "2 days". Blank → 24 hours.'],
            ['Home Collection Available', 'Optional', 'Yes or No (1/0, TRUE/FALSE accepted). Blank → Yes.'],
            ['Status', 'Optional', 'Active or Inactive. Active requires valid pricing (Net + Standard + at least 20% gross margin). Rows missing Net or Standard are forced to Inactive drafts.'],
            ['Pricing rules', '—', 'Selling = Net × (1 + Markup% ÷ 100) · Profit = Selling − Net · Margin = Profit ÷ Selling × 100 (minimum 20%) · Discount = max(0, Standard − Selling) · Discount% = Discount ÷ Standard × 100.'],
            ['Below 20% margin', '—', 'Rows whose gross margin is below 20% are rejected as invalid and listed in the error report.'],
            ['Duplicates', '—', 'Existing tests are matched by Test Code first, then by normalised Test Name. Duplicates are shown separately and can be skipped, updated (selected fields only) or imported as new tests after explicit confirmation.'],
            ['Upload limits', '—', 'CSV or XLSX, maximum 5 MB and 5000 rows per import.'],
            ['Example row', '—', 'The example row in the Tests sheet is clearly marked [EXAMPLE] and is never imported automatically.'],
        ];
    }

    // ------------------------------------------------------------------
    // Upload parsing
    // ------------------------------------------------------------------
    private static function parseUpload(array $file): array
    {
        if (!isset($file['error']) || is_array($file['error'])) {
            throw new HttpException('Please choose a CSV or Excel (.xlsx) file to upload.', 422, ['file' => 'No file was uploaded.']);
        }
        switch ((int) $file['error']) {
            case UPLOAD_ERR_OK:
                break;
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                throw new HttpException('The uploaded file is too large.', 422, ['file' => 'The file is too large.']);
            case UPLOAD_ERR_NO_FILE:
                throw new HttpException('Please choose a CSV or Excel (.xlsx) file to upload.', 422, ['file' => 'No file was uploaded.']);
            default:
                throw new HttpException('File upload failed. Please try again.', 422, ['file' => 'Upload failed.']);
        }

        $maxBytes = (int) config('uploads.max_import_bytes', self::MAX_FILE_BYTES);
        $size = (int) ($file['size'] ?? 0);
        if ($size <= 0) {
            throw new HttpException('The uploaded file is empty.', 422, ['file' => 'The file is empty.']);
        }
        if ($size > $maxBytes) {
            $maxMb = round($maxBytes / (1024 * 1024), 1);
            throw new HttpException("The uploaded file must be smaller than {$maxMb} MB.", 422, ['file' => 'File too large.']);
        }

        $originalName = (string) ($file['name'] ?? 'tests.csv');
        $originalName = basename(str_replace(['\\', "\0"], ['/', ''], $originalName));
        if ($originalName === '' || $originalName === '.') {
            $originalName = 'tests.csv';
        }
        $originalName = mb_substr($originalName, 0, 255);

        $extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
        if (!in_array($extension, ['csv', 'xlsx'], true)) {
            throw new HttpException('Unsupported file type. Upload a CSV (.csv) or Excel (.xlsx) file.', 422, ['file' => 'Only .csv and .xlsx files are accepted.']);
        }

        $tmp = (string) ($file['tmp_name'] ?? '');
        if ($tmp === '' || (!is_uploaded_file($tmp) && !is_file($tmp))) {
            throw new HttpException('Invalid upload source.', 422);
        }

        if ($extension === 'csv') {
            $content = file_get_contents($tmp);
            if ($content === false) {
                throw new HttpException('Could not read the uploaded CSV file.', 422);
            }
            $rows = self::parseCsvContent($content);
        } else {
            $rows = XlsxReader::readFile($tmp);
        }

        // Locate the header row (first non-empty row).
        $headerIndex = null;
        foreach ($rows as $i => $row) {
            $hasValue = false;
            foreach ((array) $row as $cell) {
                if (trim((string) $cell) !== '') {
                    $hasValue = true;
                    break;
                }
            }
            if ($hasValue) {
                $headerIndex = $i;
                break;
            }
        }
        if ($headerIndex === null) {
            throw new HttpException('The uploaded file contains no data. Download the template and add rows before importing.', 422, ['file' => 'The file is empty.']);
        }

        $headerRow = array_values((array) $rows[$headerIndex]);
        $headers = [];
        foreach ($headerRow as $cell) {
            $headers[] = self::cleanText((string) $cell);
        }

        $sheetRows = [];
        for ($i = $headerIndex + 1; $i < count($rows); $i++) {
            $cells = array_values((array) $rows[$i]);
            $sheetRows[] = ['row' => $i + 1, 'cells' => array_map(static fn ($c): string => (string) $c, $cells)];
        }

        $nonEmptyData = 0;
        foreach ($sheetRows as $sr) {
            foreach ($sr['cells'] as $c) {
                if (trim($c) !== '') {
                    $nonEmptyData++;
                    break;
                }
            }
        }
        if ($nonEmptyData === 0) {
            throw new HttpException('The uploaded file has a header row but no data rows.', 422, ['file' => 'No data rows found.']);
        }
        $maxRows = (int) config('uploads.max_import_rows', self::MAX_ROWS);
        if ($nonEmptyData > $maxRows) {
            throw new HttpException("The file contains {$nonEmptyData} rows; the maximum is {$maxRows} rows per import. Split the file and import in parts.", 422, ['file' => 'Too many rows.']);
        }

        return [
            'filename' => $originalName,
            'file_type' => $extension,
            'headers' => $headers,
            'header_row' => $headerIndex + 1,
            'sheet_rows' => $sheetRows,
        ];
    }

    /**
     * Parse CSV content into a 2D array. Supports UTF-8 BOM, quoted fields and
     * comma or semicolon delimiters. Exposed for automated tests.
     *
     * @return array<int, array<int, string>>
     */
    public static function parseCsvContent(string $content): array
    {
        if (str_contains($content, "\0")) {
            throw new HttpException('The uploaded CSV file appears to be corrupted (binary content detected).', 422, ['file' => 'Malformed CSV file.']);
        }
        if (str_starts_with($content, "\xEF\xBB\xBF")) {
            $content = substr($content, 3);
        }
        if (trim($content) === '') {
            throw new HttpException('The uploaded file is empty.', 422, ['file' => 'The file is empty.']);
        }

        $firstLine = strtok($content, "\r\n");
        $delimiter = ',';
        if ($firstLine !== false) {
            $commas = substr_count($firstLine, ',');
            $semicolons = substr_count($firstLine, ';');
            if ($semicolons > $commas) {
                $delimiter = ';';
            }
        }

        $fh = fopen('php://temp', 'r+');
        if ($fh === false) {
            throw new HttpException('Could not read the uploaded CSV file.', 422);
        }
        fwrite($fh, $content);
        rewind($fh);
        $rows = [];
        while (($data = fgetcsv($fh, 0, $delimiter, '"', '')) !== false) {
            if ($data === [null]) {
                continue;
            }
            $rows[] = array_map(static fn ($c): string => (string) $c, $data);
        }
        fclose($fh);
        return $rows;
    }

    // ------------------------------------------------------------------
    // Header / mapping helpers
    // ------------------------------------------------------------------
    public static function normalizeHeader(string $header): string
    {
        $header = mb_strtolower(trim($header));
        $header = preg_replace('/\x{FEFF}/u', '', $header) ?? $header;
        return preg_replace('/[^a-z0-9]+/', '', $header) ?? '';
    }

    public static function normalizeName(string $name): string
    {
        $name = mb_strtolower(trim($name));
        $name = preg_replace('/[^\p{L}\p{N}]+/u', ' ', $name) ?? $name;
        $name = preg_replace('/\s+/u', ' ', $name) ?? $name;
        return trim($name);
    }

    /**
     * @param array<int, string> $headers
     * @return array<string, int|null> field => column index
     */
    public static function suggestMapping(array $headers): array
    {
        $normalizedHeaders = [];
        foreach ($headers as $idx => $header) {
            $normalizedHeaders[$idx] = self::normalizeHeader((string) $header);
        }
        $mapping = [];
        foreach (self::FIELD_DEFS as $field => $def) {
            $mapping[$field] = null;
            $candidates = [];
            foreach (array_merge([$def['label']], $def['aliases']) as $candidate) {
                $normalized = self::normalizeHeader((string) $candidate);
                if ($normalized !== '') {
                    $candidates[$normalized] = true;
                }
            }
            foreach ($normalizedHeaders as $idx => $normalized) {
                if ($normalized !== '' && isset($candidates[$normalized])) {
                    $mapping[$field] = (int) $idx;
                    break;
                }
            }
        }
        return $mapping;
    }

    /**
     * @param array<string, mixed> $post
     * @param array<int, string> $headers
     * @return array<string, int|null>
     */
    private static function extractMapping(array $post, array $headers): array
    {
        $mapping = self::suggestMapping($headers);
        if (!array_key_exists('mapping', $post) || $post['mapping'] === '' || $post['mapping'] === null) {
            return $mapping;
        }
        $raw = $post['mapping'];
        $input = is_array($raw) ? $raw : json_decode((string) $raw, true);
        if (!is_array($input)) {
            throw new HttpException('The column mapping is invalid.', 422, ['mapping' => 'Invalid column mapping.']);
        }
        $byHeader = [];
        foreach ($headers as $idx => $header) {
            $normalized = self::normalizeHeader((string) $header);
            if ($normalized !== '' && !isset($byHeader[$normalized])) {
                $byHeader[$normalized] = $idx;
            }
        }
        $resolved = [];
        foreach (array_keys(self::FIELD_DEFS) as $field) {
            $value = $input[$field] ?? null;
            if ($value === null || $value === '' || $value === -1 || $value === '-1') {
                $resolved[$field] = null;
                continue;
            }
            if (is_int($value) || (is_string($value) && ctype_digit($value))) {
                $idx = (int) $value;
                $resolved[$field] = ($idx >= 0 && $idx < count($headers)) ? $idx : null;
            } else {
                $resolved[$field] = $byHeader[self::normalizeHeader((string) $value)] ?? null;
            }
        }
        return $resolved;
    }

    /**
     * @param array<string, mixed> $post
     * @return array{strategy:string, update_fields:string[], confirm_pricing_update:bool, confirm_new_duplicates:bool, row_actions:array<string,string>}
     */
    private static function extractOptions(array $post): array
    {
        $strategy = (string) ($post['strategy'] ?? 'skip');
        if (!in_array($strategy, ['skip', 'update', 'new'], true)) {
            throw new HttpException('Invalid duplicate handling option.', 422, ['strategy' => 'Choose skip, update or new.']);
        }

        $updateFields = [];
        if (isset($post['update_fields']) && $post['update_fields'] !== '') {
            $raw = $post['update_fields'];
            $list = is_array($raw) ? $raw : json_decode((string) $raw, true);
            if (is_array($list)) {
                $updateFields = array_values(array_intersect(self::UPDATE_FIELDS, array_map('strval', $list)));
            }
        }

        $rowActions = [];
        if (isset($post['row_actions']) && $post['row_actions'] !== '') {
            $raw = $post['row_actions'];
            $map = is_array($raw) ? $raw : json_decode((string) $raw, true);
            if (is_array($map)) {
                foreach ($map as $rowKey => $action) {
                    $action = (string) $action;
                    if (in_array($action, ['skip', 'update', 'new'], true)) {
                        $rowActions[(string) (int) $rowKey] = $action;
                    }
                }
            }
        }

        return [
            'strategy' => $strategy,
            'update_fields' => $updateFields,
            'confirm_pricing_update' => self::isTruthy($post['confirm_pricing_update'] ?? false),
            'confirm_new_duplicates' => self::isTruthy($post['confirm_new_duplicates'] ?? false),
            'row_actions' => $rowActions,
        ];
    }

    private static function isTruthy($value): bool
    {
        if (is_bool($value)) {
            return $value;
        }
        return in_array(strtolower(trim((string) $value)), ['1', 'true', 'yes', 'on'], true);
    }

    // ------------------------------------------------------------------
    // Context (existing tests & categories) — read only
    // ------------------------------------------------------------------
    private static function loadContext(): array
    {
        $byCode = [];
        $byName = [];
        $byId = [];
        $tests = Database::fetchAll(
            'SELECT id, code, name, category_id, description, sample_type, sample_requirements, preparation_instructions,
                    report_turnaround_hours, price, net_amount, standard_amount, markup_percent, profit_amount,
                    profit_margin_percent, discount_amount, discount_percent, pricing_status, home_collection_available, status
             FROM tests WHERE deleted_at IS NULL'
        );
        foreach ($tests as $test) {
            $code = strtoupper(trim((string) $test['code']));
            $byCode[$code] = $test;
            $normName = self::normalizeName((string) $test['name']);
            if ($normName !== '' && !isset($byName[$normName])) {
                $byName[$normName] = $test;
            }
            $byId[(int) $test['id']] = $test;
        }

        $categories = [];
        $maxSort = 0;
        foreach (Database::fetchAll('SELECT id, name, sort_order FROM test_categories') as $cat) {
            $norm = self::normalizeName((string) $cat['name']);
            if ($norm !== '' && !isset($categories[$norm])) {
                $categories[$norm] = (int) $cat['id'];
            }
            $maxSort = max($maxSort, (int) $cat['sort_order']);
        }

        return [
            'by_code' => $byCode,
            'by_name' => $byName,
            'by_id' => $byId,
            'categories' => $categories,
            'max_sort_order' => $maxSort,
            'existing_codes' => array_fill_keys(array_keys($byCode), true),
        ];
    }

    // ------------------------------------------------------------------
    // Row evaluation (pure — no DB writes; exposed for automated tests)
    // ------------------------------------------------------------------
    /**
     * @param array{sheet_rows: array<int, array{row:int, cells: array<int, string>}>} $parsed
     * @param array<string, int|null> $mapping
     * @param array<string, mixed> $context
     * @return array{rows: array<int, array<string, mixed>>, example_rows_ignored: int}
     */
    public static function evaluateRows(array $parsed, array $mapping, array $context): array
    {
        $rows = [];
        $exampleCount = 0;
        $usedCodes = $context['existing_codes'] ?? [];
        $fileCodes = [];
        $fileNames = [];

        foreach ($parsed['sheet_rows'] as $sheetRow) {
            $cells = $sheetRow['cells'];
            $rowNo = (int) $sheetRow['row'];

            $anyValue = false;
            foreach ($cells as $cell) {
                if (trim((string) $cell) !== '') {
                    $anyValue = true;
                    break;
                }
            }
            if (!$anyValue) {
                continue;
            }

            $get = static function (string $field) use ($cells, $mapping): string {
                $idx = $mapping[$field] ?? null;
                if ($idx === null) {
                    return '';
                }
                return self::cleanText((string) ($cells[$idx] ?? ''));
            };

            $rawName = $get('name');
            if (stripos($rawName, self::EXAMPLE_PREFIX) === 0) {
                $exampleCount++;
                continue;
            }

            $errors = [];
            $warnings = [];
            $provided = [];
            foreach (array_keys(self::FIELD_DEFS) as $field) {
                $provided[$field] = $get($field) !== '';
            }

            // --- Name
            $name = $rawName;
            if ($name === '') {
                $errors[] = 'Test Name is required.';
            } elseif (mb_strlen($name) > 150) {
                $errors[] = 'Test Name must not exceed 150 characters.';
            }

            // --- Code
            $codeRaw = strtoupper($get('code'));
            $code = $codeRaw;
            $codeGenerated = false;
            if ($codeRaw !== '' && !preg_match('/^[A-Z0-9_-]{1,40}$/', $codeRaw)) {
                $errors[] = 'Test Code may only contain letters, numbers, hyphens and underscores (max 40 characters).';
            }

            // --- Category
            $categoryInput = $get('category');
            if (mb_strlen($categoryInput) > 120) {
                $errors[] = 'Category must not exceed 120 characters.';
            }
            $category = $categoryInput !== '' ? $categoryInput : self::DEFAULT_CATEGORY;
            $categoryNew = !isset($context['categories'][self::normalizeName($category)]);
            if ($categoryInput === '') {
                $warnings[] = 'Category missing — "' . self::DEFAULT_CATEGORY . '" will be used.';
            } elseif ($categoryNew) {
                $warnings[] = 'New category "' . $category . '" will be created on import.';
            }

            // --- Text fields
            $description = $get('description');
            if (mb_strlen($description) > 5000) {
                $errors[] = 'Description must not exceed 5000 characters.';
            }
            $sampleTypeInput = $get('sample_type');
            if (mb_strlen($sampleTypeInput) > 100) {
                $errors[] = 'Sample Type must not exceed 100 characters.';
            }
            $sampleType = $sampleTypeInput !== '' ? $sampleTypeInput : self::DEFAULT_SAMPLE_TYPE;
            if ($sampleTypeInput === '') {
                $warnings[] = 'Sample Type missing — "' . self::DEFAULT_SAMPLE_TYPE . '" will be used.';
            }
            $sampleRequirements = $get('sample_requirements');
            if (mb_strlen($sampleRequirements) > 2000) {
                $errors[] = 'Sample Requirements must not exceed 2000 characters.';
            }
            $prepInstructions = $get('preparation_instructions');
            if (mb_strlen($prepInstructions) > 5000) {
                $errors[] = 'Preparation Instructions must not exceed 5000 characters.';
            }

            // --- Money fields
            $netRaw = $get('net_amount');
            $standardRaw = $get('standard_amount');
            $markupRaw = $get('markup_percent');
            $net = self::parseMoneyValue($netRaw, 'Net Amount', $errors);
            $standard = self::parseMoneyValue($standardRaw, 'Standard Amount', $errors);
            $markup = PricingService::DEFAULT_MARKUP_PERCENT;
            if ($markupRaw !== '') {
                $markupNum = self::parseNumberValue($markupRaw);
                if ($markupNum === null || $markupNum < 0 || $markupNum > 1000) {
                    $errors[] = 'Markup % must be a number between 0 and 1000.';
                } else {
                    $markup = round($markupNum, 2);
                }
            }
            $missingNet = $netRaw === '';
            $missingStandard = $standardRaw === '';

            // --- Pricing (central service; uploaded selling/discount are never trusted)
            $pricing = PricingService::compute([
                'net_amount' => $net,
                'standard_amount' => $standard,
                'markup_percent' => $markup,
            ]);
            $belowMinimumMargin = $pricing['pricing_status'] === 'below_minimum_margin';
            if ($belowMinimumMargin) {
                $errors[] = sprintf(
                    'Profit margin is %.2f%%, below the minimum %.0f%%. Increase the markup or selling amount.',
                    (float) $pricing['profit_margin_percent'],
                    PricingService::MIN_PROFIT_MARGIN_PERCENT
                );
            }
            if ($missingNet) {
                $warnings[] = 'Net Amount missing — will be imported as an INCOMPLETE inactive draft (not published).';
            } elseif ($net !== null && $missingStandard) {
                $warnings[] = 'Standard Amount missing — will be imported as an inactive draft (no discount calculated).';
            }

            // Compare uploaded calculated columns for transparency only.
            $upSellingRaw = $get('selling_amount');
            if ($upSellingRaw !== '') {
                $upSelling = self::parseNumberValue($upSellingRaw);
                if ($missingNet) {
                    $warnings[] = 'Uploaded Selling Amount ignored — Net Amount is missing.';
                } elseif ($upSelling !== null && $net !== null && abs($upSelling - (float) $pricing['selling_amount']) > 0.01) {
                    $warnings[] = sprintf(
                        'Uploaded Selling Amount %s does not match the calculated %s — the calculated value will be used.',
                        self::formatMoney($upSelling),
                        self::formatMoney((float) $pricing['selling_amount'])
                    );
                }
            }
            $upDiscountRaw = $get('discount_amount');
            if ($upDiscountRaw !== '' && $pricing['discount_amount'] !== null) {
                $upDiscount = self::parseNumberValue($upDiscountRaw);
                if ($upDiscount !== null && abs($upDiscount - (float) $pricing['discount_amount']) > 0.01) {
                    $warnings[] = sprintf(
                        'Uploaded Discount Amount %s does not match the calculated %s — recalculated value will be used.',
                        self::formatMoney($upDiscount),
                        self::formatMoney((float) $pricing['discount_amount'])
                    );
                }
            }
            $upDiscountPctRaw = $get('discount_percent');
            if ($upDiscountPctRaw !== '' && $pricing['discount_percent'] !== null) {
                $upDiscountPct = self::parseNumberValue($upDiscountPctRaw);
                if ($upDiscountPct !== null && abs($upDiscountPct - (float) $pricing['discount_percent']) > 0.05) {
                    $warnings[] = sprintf(
                        'Uploaded Discount %% %s does not match the calculated %s%% — recalculated value will be used.',
                        rtrim(rtrim(number_format($upDiscountPct, 2, '.', ''), '0'), '.'),
                        rtrim(rtrim(number_format((float) $pricing['discount_percent'], 2, '.', ''), '0'), '.')
                    );
                }
            }

            // --- Report time
            $turnaroundRaw = $get('report_turnaround_hours');
            $turnaround = null;
            if ($turnaroundRaw !== '') {
                $turnaround = self::parseTurnaround($turnaroundRaw);
                if ($turnaround === null) {
                    $errors[] = 'Report Time must be a number of hours (e.g. 24) or text like "48 hours" or "2 days" (1–720 hours).';
                }
            }
            $turnaroundValue = $turnaround ?? 24;

            // --- Home collection
            $homeRaw = $get('home_collection_available');
            $homeCollection = 1;
            if ($homeRaw !== '') {
                $norm = strtolower(trim($homeRaw));
                if (in_array($norm, ['yes', 'y', '1', 'true', 'available', 'enabled', 'active'], true)) {
                    $homeCollection = 1;
                } elseif (in_array($norm, ['no', 'n', '0', 'false', 'not available', 'unavailable', 'disabled', 'inactive', 'lab only', 'lab visit only'], true)) {
                    $homeCollection = 0;
                } else {
                    $errors[] = 'Home Collection Available must be Yes or No.';
                }
            }

            // --- Status
            $statusRaw = $get('status');
            $requestedStatus = 'active';
            if ($statusRaw !== '') {
                $norm = strtolower(trim($statusRaw));
                if (in_array($norm, ['active', 'a', 'yes', '1', 'true', 'enabled', 'published'], true)) {
                    $requestedStatus = 'active';
                } elseif (in_array($norm, ['inactive', 'i', 'no', '0', 'false', 'disabled', 'draft', 'unpublished'], true)) {
                    $requestedStatus = 'inactive';
                } else {
                    $errors[] = 'Status must be Active or Inactive.';
                }
            }

            // --- Code generation when missing
            if ($code === '' && $name !== '') {
                $code = self::generateCode($name, $usedCodes);
                $codeGenerated = true;
                $usedCodes[$code] = true;
                $warnings[] = 'No Test Code provided — generated code: ' . $code;
            }

            // --- Duplicate detection: code, then normalised name (DB, then within the file)
            $dup = null;
            $normName = self::normalizeName($name);
            if ($code !== '' && isset($context['by_code'][$code])) {
                $existing = $context['by_code'][$code];
                $dup = [
                    'match' => 'code',
                    'existing_id' => (int) $existing['id'],
                    'existing_code' => (string) $existing['code'],
                    'existing_name' => (string) $existing['name'],
                    'existing_status' => (string) $existing['status'],
                ];
            } elseif ($normName !== '' && isset($context['by_name'][$normName])) {
                $existing = $context['by_name'][$normName];
                $dup = [
                    'match' => 'name',
                    'existing_id' => (int) $existing['id'],
                    'existing_code' => (string) $existing['code'],
                    'existing_name' => (string) $existing['name'],
                    'existing_status' => (string) $existing['status'],
                ];
            } elseif ($code !== '' && isset($fileCodes[$code])) {
                $dup = [
                    'match' => 'in_file',
                    'field' => 'code',
                    'row' => $fileCodes[$code]['row'],
                    'existing_id' => null,
                    'existing_code' => $code,
                    'existing_name' => $fileCodes[$code]['name'],
                    'existing_status' => null,
                ];
            } elseif ($normName !== '' && isset($fileNames[$normName])) {
                $dup = [
                    'match' => 'in_file',
                    'field' => 'name',
                    'row' => $fileNames[$normName]['row'],
                    'existing_id' => null,
                    'existing_code' => $fileNames[$normName]['code'],
                    'existing_name' => $fileNames[$normName]['name'],
                    'existing_status' => null,
                ];
            }

            if ($code !== '' && !isset($fileCodes[$code])) {
                $fileCodes[$code] = ['row' => $rowNo, 'name' => $name];
            }
            if ($normName !== '' && !isset($fileNames[$normName])) {
                $fileNames[$normName] = ['row' => $rowNo, 'code' => $code, 'name' => $name];
            }

            // --- Classification
            $classification = 'valid';
            if ($errors !== []) {
                $classification = 'invalid';
            } elseif ($dup !== null) {
                $classification = 'duplicate';
            } elseif ($missingNet || $missingStandard) {
                $classification = 'review';
            }

            $effectiveStatus = $requestedStatus;
            if ($classification === 'invalid' || $classification === 'review') {
                $effectiveStatus = 'inactive';
            }
            if ($classification === 'review' && $requestedStatus === 'active') {
                $warnings[] = 'Row will be saved as an inactive draft because Net Amount or Standard Amount is missing.';
            }

            $rows[] = [
                'row' => $rowNo,
                'name' => $name,
                'code' => $code,
                'code_generated' => $codeGenerated,
                'category' => $category,
                'category_new' => $categoryNew,
                'description' => $description,
                'sample_type' => $sampleType,
                'sample_requirements' => $sampleRequirements,
                'preparation_instructions' => $prepInstructions,
                'report_turnaround_hours' => $turnaroundValue,
                'home_collection_available' => $homeCollection,
                'requested_status' => $requestedStatus,
                'effective_status' => $effectiveStatus,
                'net_amount' => $net,
                'standard_amount' => $standard,
                'markup_percent' => $markup,
                'selling_amount' => (float) $pricing['selling_amount'],
                'discount_amount' => $pricing['discount_amount'],
                'discount_percent' => $pricing['discount_percent'],
                'profit_amount' => $pricing['profit_amount'],
                'profit_margin_percent' => $pricing['profit_margin_percent'],
                'pricing_status' => $pricing['pricing_status'],
                'classification' => $classification,
                'errors' => $errors,
                'warnings' => $warnings,
                'provided' => $provided,
                'duplicate' => $dup,
                'missing_net' => $missingNet,
                'missing_standard' => $missingStandard,
                'below_minimum_margin' => $belowMinimumMargin,
                'resolved_action' => null,
                'final_code' => null,
            ];
        }

        return ['rows' => $rows, 'example_rows_ignored' => $exampleCount];
    }

    private static function cleanText(string $value): string
    {
        $value = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $value) ?? $value;
        return trim($value);
    }

    /** Lenient number parser for money/percent cells (strips currency symbols and commas). */
    private static function parseNumberValue(string $raw): ?float
    {
        $clean = trim($raw);
        if ($clean === '') {
            return null;
        }
        $clean = preg_replace('/^(?:rs\.?|inr|₹)\s*/iu', '', $clean) ?? $clean;
        $clean = str_replace([',', ' ', '₹'], '', $clean);
        if ($clean === '' || !is_numeric($clean)) {
            return null;
        }
        return (float) $clean;
    }

    private static function parseMoneyValue(string $raw, string $label, array &$errors): ?float
    {
        if (trim($raw) === '') {
            return null;
        }
        $value = self::parseNumberValue($raw);
        if ($value === null) {
            $errors[] = $label . ' must be a valid number.';
            return null;
        }
        if ($value < 0) {
            $errors[] = $label . ' cannot be negative.';
            return null;
        }
        if ($value > 1000000) {
            $errors[] = $label . ' must not exceed 1,000,000.';
            return null;
        }
        return round($value, 2);
    }

    private static function parseTurnaround(string $raw): ?int
    {
        $raw = trim($raw);
        if (preg_match('/^(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)?$/i', $raw, $m)) {
            $hours = (float) $m[1];
        } elseif (preg_match('/^(\d+(?:\.\d+)?)\s*(?:d|day|days)$/i', $raw, $m)) {
            $hours = (float) $m[1] * 24;
        } else {
            return null;
        }
        $int = (int) round($hours);
        return ($int >= 1 && $int <= 720) ? $int : null;
    }

    private static function formatMoney(float $value): string
    {
        return '₹' . number_format($value, 2, '.', ',');
    }

    private static function generateCode(string $name, array $usedCodes): string
    {
        $slug = strtoupper(preg_replace('/[^A-Za-z0-9]+/', '-', $name) ?? '');
        $slug = trim($slug, '-');
        if ($slug === '') {
            $slug = 'TEST';
        }
        $base = 'IMP-' . substr($slug, 0, 30);
        $base = rtrim($base, '-');
        $candidate = $base;
        $i = 2;
        while (isset($usedCodes[$candidate])) {
            $suffix = '-' . $i;
            $candidate = substr($base, 0, 40 - strlen($suffix)) . $suffix;
            $i++;
        }
        return $candidate;
    }

    // ------------------------------------------------------------------
    // Action resolution (duplicate handling) & summary
    // ------------------------------------------------------------------
    /**
     * @param array<int, array<string, mixed>> $rows evaluated rows (mutated with resolved_action/final_code)
     * @param array{strategy:string, update_fields:string[], confirm_pricing_update:bool, confirm_new_duplicates:bool, row_actions:array<string,string>} $options
     * @param array<string, mixed> $context
     * @param int $exampleRowsIgnored
     * @return array{rows: array<int, array<string, mixed>>, summary: array<string, int>, options: array<string, mixed>}
     */
    public static function resolveActions(array $rows, array $options, array $context, int $exampleRowsIgnored = 0): array
    {
        $strategy = $options['strategy'];
        $updateFields = $options['update_fields'];
        $anyUpdate = $strategy === 'update' || in_array('update', $options['row_actions'], true);

        if ($anyUpdate && $updateFields === []) {
            throw new HttpException('Select at least one field to update for existing tests.', 422, ['update_fields' => 'Select at least one field to update.']);
        }
        if ($strategy === 'new' && !$options['confirm_new_duplicates']) {
            throw new HttpException('Confirm that the duplicate rows are genuinely different tests before importing them as new.', 422, ['confirm_new_duplicates' => 'Confirmation is required to import duplicates as new tests.']);
        }
        $pricingSelected = array_values(array_intersect($updateFields, self::PRICING_UPDATE_FIELDS)) !== [];
        if ($pricingSelected && $anyUpdate && !$options['confirm_pricing_update']) {
            throw new HttpException('Pricing fields are selected for update — explicit confirmation is required before overwriting existing prices.', 422, ['confirm_pricing_update' => 'Confirm pricing updates before continuing.']);
        }

        $usedCodes = $context['existing_codes'] ?? [];

        foreach ($rows as &$row) {
            $classification = (string) $row['classification'];
            $row['resolved_action'] = 'invalid';
            $row['final_code'] = null;

            if ($classification === 'invalid') {
                $row['resolved_action'] = 'invalid';
                continue;
            }

            if ($classification === 'duplicate') {
                $rowKey = (string) $row['row'];
                $action = $options['row_actions'][$rowKey] ?? $strategy;
                if ($action === 'update') {
                    if (($row['duplicate']['match'] ?? '') === 'in_file') {
                        $row['resolved_action'] = 'skip';
                        $row['warnings'][] = 'In-file duplicate — cannot update a database record (skipped).';
                        continue;
                    }
                    $row['resolved_action'] = 'update';
                    continue;
                }
                if ($action === 'new') {
                    $base = (string) $row['code'];
                    $candidate = $base;
                    $i = 2;
                    while (isset($usedCodes[$candidate]) || $candidate === '') {
                        $suffix = '-' . $i;
                        $prefix = $base !== '' ? $base : 'IMP-TEST';
                        $candidate = substr($prefix, 0, 40 - strlen($suffix)) . $suffix;
                        $i++;
                    }
                    $row['final_code'] = $candidate;
                    $row['resolved_action'] = 'create_new';
                    $usedCodes[$candidate] = true;
                    if ($candidate !== $base) {
                        $row['warnings'][] = 'Duplicate code "' . $base . '" — imported as new test with code ' . $candidate . '.';
                    }
                    continue;
                }
                $row['resolved_action'] = 'skip';
                continue;
            }

            // valid / review → create
            $base = (string) $row['code'];
            $candidate = $base;
            $i = 2;
            while ($candidate === '' || isset($usedCodes[$candidate])) {
                $suffix = '-' . $i;
                $prefix = $base !== '' ? $base : 'IMP-TEST';
                $candidate = substr($prefix, 0, 40 - strlen($suffix)) . $suffix;
                $i++;
            }
            $row['final_code'] = $candidate;
            $row['resolved_action'] = 'create';
            $usedCodes[$candidate] = true;
        }
        unset($row);

        $summary = [
            'total_uploaded' => count($rows),
            'valid_new' => 0,
            'requires_review' => 0,
            'existing_duplicates' => 0,
            'invalid_records' => 0,
            'missing_net_amount' => 0,
            'missing_standard_amount' => 0,
            'below_minimum_margin' => 0,
            'duplicates_skip' => 0,
            'duplicates_update' => 0,
            'duplicates_new' => 0,
            'ready_to_import' => 0,
            'error_rows' => 0,
            'example_rows_ignored' => $exampleRowsIgnored,
        ];

        foreach ($rows as $row) {
            $classification = (string) $row['classification'];
            if ($classification === 'valid') {
                $summary['valid_new']++;
            } elseif ($classification === 'review') {
                $summary['requires_review']++;
            } elseif ($classification === 'duplicate') {
                $summary['existing_duplicates']++;
            } elseif ($classification === 'invalid') {
                $summary['invalid_records']++;
            }
            if (!empty($row['missing_net']) && $classification !== 'invalid') {
                $summary['missing_net_amount']++;
            }
            if (!empty($row['missing_standard']) && !empty($row['provided']['net_amount']) && $classification !== 'invalid') {
                $summary['missing_standard_amount']++;
            }
            if (!empty($row['below_minimum_margin'])) {
                $summary['below_minimum_margin']++;
            }
            if ($classification === 'duplicate') {
                if ($row['resolved_action'] === 'skip') {
                    $summary['duplicates_skip']++;
                } elseif ($row['resolved_action'] === 'update') {
                    $summary['duplicates_update']++;
                } elseif ($row['resolved_action'] === 'create_new') {
                    $summary['duplicates_new']++;
                }
            }
            if (in_array($row['resolved_action'], ['create', 'create_new', 'update'], true)) {
                $summary['ready_to_import']++;
            }
            if (($row['errors'] ?? []) !== []) {
                $summary['error_rows']++;
            }
        }

        return ['rows' => $rows, 'summary' => $summary, 'options' => $options];
    }

    // ------------------------------------------------------------------
    // Preview (read-only)
    // ------------------------------------------------------------------
    public static function preview(array $file, array $post): array
    {
        $parsed = self::parseUpload($file);
        $mapping = self::extractMapping($post, $parsed['headers']);
        if ($mapping['name'] === null) {
            throw new HttpException('Map a column for Test Name before previewing.', 422, ['mapping' => 'Test Name must be mapped to a column.']);
        }
        $options = self::extractOptions($post);
        $context = self::loadContext();

        $evaluated = self::evaluateRows($parsed, $mapping, $context);
        $resolved = self::resolveActions($evaluated['rows'], $options, $context, $evaluated['example_rows_ignored']);

        $fields = [];
        foreach (self::FIELD_DEFS as $key => $def) {
            $fields[] = [
                'key' => $key,
                'label' => $def['label'],
                'required' => $def['required'],
                'calculated' => $def['calculated'],
            ];
        }

        return [
            'file' => [
                'filename' => $parsed['filename'],
                'file_type' => $parsed['file_type'],
                'header_row' => $parsed['header_row'],
                'total_rows' => count($resolved['rows']),
            ],
            'headers' => $parsed['headers'],
            'mapping' => $mapping,
            'fields' => $fields,
            'update_fields' => self::UPDATE_FIELDS,
            'pricing_update_fields' => self::PRICING_UPDATE_FIELDS,
            'options' => $resolved['options'],
            'summary' => $resolved['summary'],
            'rows' => $resolved['rows'],
        ];
    }

    // ------------------------------------------------------------------
    // Import (explicit confirm — writes)
    // ------------------------------------------------------------------
    public static function import(array $file, array $post, array $actor): array
    {
        $parsed = self::parseUpload($file);
        $mapping = self::extractMapping($post, $parsed['headers']);
        if ($mapping['name'] === null) {
            throw new HttpException('Map a column for Test Name before importing.', 422, ['mapping' => 'Test Name must be mapped to a column.']);
        }
        $options = self::extractOptions($post);
        $context = self::loadContext();
        $evaluated = self::evaluateRows($parsed, $mapping, $context);
        $resolved = self::resolveActions($evaluated['rows'], $options, $context, $evaluated['example_rows_ignored']);
        $rows = $resolved['rows'];
        $summary = $resolved['summary'];

        $importId = Database::insert(
            "INSERT INTO test_imports (filename, file_type, uploaded_by_user_id, duplicate_strategy, total_rows, status, created_at)
             VALUES (?, ?, ?, ?, ?, 'processing', NOW())",
            [$parsed['filename'], $parsed['file_type'], (int) $actor['id'], $options['strategy'], count($rows)]
        );

        $imported = 0;
        $updated = 0;
        $skipped = 0;
        $failed = 0;
        $categoriesCreated = 0;
        $categoryCache = $context['categories'];
        $maxSort = (int) $context['max_sort_order'];
        $reportRows = [];
        $createdIds = [];
        $updatedIds = [];
        $batchCounter = 0;

        try {
            foreach ($rows as &$row) {
                $action = (string) $row['resolved_action'];
                $outcome = '';
                $errors = $row['errors'] ?? [];
                $warnings = $row['warnings'] ?? [];
                $finalCode = $row['final_code'] ?? null;

                try {
                    if ($action === 'invalid') {
                        $failed++;
                        $outcome = 'invalid';
                    } elseif ($action === 'skip') {
                        $skipped++;
                        $outcome = 'skipped';
                    } elseif ($action === 'update') {
                        $existingId = (int) ($row['duplicate']['existing_id'] ?? 0);
                        $result = Database::transaction(function () use ($existingId, $row, $options, &$categoryCache, &$categoriesCreated, &$maxSort): array {
                            $existing = Database::fetchOne('SELECT * FROM tests WHERE id = ? AND deleted_at IS NULL', [$existingId]);
                            if ($existing === null) {
                                throw new HttpException('The matched existing test is no longer available.', 409);
                            }
                            $payload = [];
                            $fields = $options['update_fields'];
                            $provided = $row['provided'];
                            if (in_array('category', $fields, true) && $provided['category']) {
                                $payload['category_id'] = self::ensureCategoryId($row['category'], $categoryCache, $categoriesCreated, $maxSort);
                            }
                            if (in_array('description', $fields, true) && $provided['description']) {
                                $payload['description'] = $row['description'];
                            }
                            if (in_array('sample_type', $fields, true) && $provided['sample_type']) {
                                $payload['sample_type'] = $row['sample_type'];
                            }
                            if (in_array('sample_requirements', $fields, true) && $provided['sample_requirements']) {
                                $payload['sample_requirements'] = $row['sample_requirements'];
                            }
                            if (in_array('preparation_instructions', $fields, true) && $provided['preparation_instructions']) {
                                $payload['preparation_instructions'] = $row['preparation_instructions'];
                            }
                            if (in_array('report_turnaround_hours', $fields, true) && $provided['report_turnaround_hours']) {
                                $payload['report_turnaround_hours'] = $row['report_turnaround_hours'];
                            }
                            if (in_array('home_collection_available', $fields, true) && $provided['home_collection_available']) {
                                $payload['home_collection_available'] = $row['home_collection_available'];
                            }
                            if (in_array('status', $fields, true) && $provided['status']) {
                                $payload['status'] = $row['requested_status'];
                            }
                            if (in_array('net_amount', $fields, true) && $provided['net_amount']) {
                                $payload['net_amount'] = $row['net_amount'];
                            }
                            if (in_array('standard_amount', $fields, true) && $provided['standard_amount']) {
                                $payload['standard_amount'] = $row['standard_amount'];
                            }
                            if (in_array('markup_percent', $fields, true) && $provided['markup_percent']) {
                                $payload['markup_percent'] = $row['markup_percent'];
                            }
                            if ($payload === []) {
                                return ['skipped' => true];
                            }
                            $test = TestService::adminTestUpdate($existingId, $payload);
                            return ['skipped' => false, 'test' => $test];
                        });

                        if (!empty($result['skipped'])) {
                            $skipped++;
                            $outcome = 'skipped';
                            $warnings[] = 'No approved fields had values to update — existing test left unchanged.';
                        } else {
                            $updated++;
                            $outcome = 'updated';
                            $updatedIds[] = $existingId;
                        }
                    } else {
                        // create / create_new
                        $isDuplicateNew = $action === 'create_new';
                        $result = Database::transaction(function () use ($row, $finalCode, &$categoryCache, &$categoriesCreated, &$maxSort): array {
                            $categoryId = self::ensureCategoryId($row['category'], $categoryCache, $categoriesCreated, $maxSort);
                            $payload = [
                                'category_id' => $categoryId,
                                'code' => $finalCode,
                                'name' => $row['name'],
                                'description' => $row['description'] !== '' ? $row['description'] : null,
                                'sample_type' => $row['sample_type'],
                                'sample_requirements' => $row['sample_requirements'] !== '' ? $row['sample_requirements'] : null,
                                'preparation_instructions' => $row['preparation_instructions'] !== '' ? $row['preparation_instructions'] : null,
                                'report_turnaround_hours' => $row['report_turnaround_hours'],
                                'net_amount' => $row['net_amount'],
                                'standard_amount' => $row['standard_amount'],
                                'markup_percent' => $row['markup_percent'],
                                'selling_amount' => $row['selling_amount'],
                                'home_collection_available' => $row['home_collection_available'],
                                'is_popular' => 0,
                                'status' => $row['effective_status'],
                            ];
                            return TestService::adminTestCreate($payload);
                        });
                        $imported++;
                        $createdIds[] = (int) $result['id'];
                        if ($isDuplicateNew) {
                            $outcome = 'imported_as_new';
                        } elseif ($row['classification'] === 'review') {
                            $outcome = 'imported_draft';
                        } else {
                            $outcome = 'imported';
                        }
                    }
                } catch (HttpException $e) {
                    $failed++;
                    $outcome = 'failed';
                    $messages = $e->getErrors();
                    if ($messages !== []) {
                        foreach ($messages as $message) {
                            $errors[] = (string) $message;
                        }
                    } else {
                        $errors[] = $e->getMessage();
                    }
                } catch (Throwable $e) {
                    $failed++;
                    $outcome = 'failed';
                    $errors[] = 'Unexpected error while saving this row.';
                    Logger::error('Test import row failed', [
                        'import_id' => $importId,
                        'row' => $row['row'],
                        'message' => $e->getMessage(),
                    ]);
                }

                if ($outcome !== 'imported' || $warnings !== []) {
                    $dup = $row['duplicate'] ?? null;
                    $dupText = '';
                    if ($dup !== null) {
                        if (($dup['match'] ?? '') === 'in_file') {
                            $dupText = 'Duplicate ' . ($dup['field'] ?? 'name') . ' within file (row ' . ($dup['row'] ?? '?') . ')';
                        } else {
                            $dupText = ucfirst((string) ($dup['match'] ?? 'match')) . ' match: ' . ($dup['existing_code'] ?? '') . ' — ' . ($dup['existing_name'] ?? '');
                        }
                    }
                    $reportRows[] = [
                        'row' => $row['row'],
                        'outcome' => $outcome,
                        'classification' => $row['classification'],
                        'name' => $row['name'],
                        'code' => $outcome === 'updated' ? ($dup['existing_code'] ?? $row['code']) : ($finalCode ?? $row['code']),
                        'errors' => array_values(array_unique($errors)),
                        'warnings' => array_values(array_unique($warnings)),
                        'duplicate_match' => $dupText,
                    ];
                }

                $batchCounter++;
                if ($batchCounter % self::BATCH_SIZE === 0) {
                    gc_collect_cycles();
                }
            }
            unset($row);

            $status = 'completed';
            if ($failed > 0) {
                $status = ($imported + $updated) > 0 ? 'partial' : 'failed';
            }

            $summaryPayload = [
                'total_rows' => count($rows),
                'imported_count' => $imported,
                'updated_count' => $updated,
                'skipped_count' => $skipped,
                'failed_count' => $failed,
                'categories_created' => $categoriesCreated,
                'example_rows_ignored' => $evaluated['example_rows_ignored'],
                'duplicate_strategy' => $options['strategy'],
                'update_fields' => $options['update_fields'],
                'created_ids' => array_slice($createdIds, 0, 500),
                'updated_ids' => array_slice($updatedIds, 0, 500),
                'summary' => $summary,
            ];

            Database::execute(
                'UPDATE test_imports SET total_rows = ?, imported_count = ?, updated_count = ?, skipped_count = ?, failed_count = ?,
                    status = ?, summary = ?, errors = ?, completed_at = NOW() WHERE id = ?',
                [
                    count($rows),
                    $imported,
                    $updated,
                    $skipped,
                    $failed,
                    $status,
                    json_encode($summaryPayload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    $reportRows === [] ? null : json_encode($reportRows, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
                    $importId,
                ]
            );

            Audit::log((int) $actor['id'], 'tests.imported', 'test_imports', $importId, [
                'filename' => $parsed['filename'],
                'file_type' => $parsed['file_type'],
                'strategy' => $options['strategy'],
                'total_rows' => count($rows),
                'imported' => $imported,
                'updated' => $updated,
                'skipped' => $skipped,
                'failed' => $failed,
                'categories_created' => $categoriesCreated,
            ]);
        } catch (Throwable $e) {
            Logger::error('Test import failed', ['import_id' => $importId, 'message' => $e->getMessage()]);
            @Database::execute(
                "UPDATE test_imports SET status = 'failed', completed_at = NOW(), failed_count = ? WHERE id = ?",
                [count($rows), $importId]
            );
            Audit::log((int) $actor['id'], 'tests.import_failed', 'test_imports', $importId, [
                'filename' => $parsed['filename'],
                'message' => $e->getMessage(),
            ]);
            throw new HttpException('The import could not be completed. Existing tests were not changed. See import history for details.', 500);
        }

        return [
            'import_id' => $importId,
            'status' => $status,
            'filename' => $parsed['filename'],
            'file_type' => $parsed['file_type'],
            'total_rows' => count($rows),
            'imported_count' => $imported,
            'updated_count' => $updated,
            'skipped_count' => $skipped,
            'failed_count' => $failed,
            'categories_created' => $categoriesCreated,
            'example_rows_ignored' => $evaluated['example_rows_ignored'],
            'error_rows_total' => count($reportRows),
            'error_rows' => array_slice($reportRows, 0, self::MAX_ERROR_REPORT_ROWS),
        ];
    }

    private static function ensureCategoryId(string $name, array &$cache, int &$createdCount, int &$maxSort): int
    {
        $norm = self::normalizeName($name);
        if ($norm === '') {
            $name = self::DEFAULT_CATEGORY;
            $norm = self::normalizeName($name);
        }
        if (isset($cache[$norm])) {
            return (int) $cache[$norm];
        }

        $slug = TestService::slugify($name);
        if ($slug === '') {
            $slug = 'category-' . substr(md5($name), 0, 8);
        }

        $existing = Database::fetchOne('SELECT id, deleted_at, status FROM test_categories WHERE slug = ? LIMIT 1', [$slug]);
        if ($existing !== null) {
            if ($existing['deleted_at'] !== null || $existing['status'] !== 'active') {
                Database::execute("UPDATE test_categories SET deleted_at = NULL, status = 'active', updated_at = NOW() WHERE id = ?", [(int) $existing['id']]);
            }
            $cache[$norm] = (int) $existing['id'];
            return (int) $existing['id'];
        }

        $maxSort++;
        $id = Database::insert(
            "INSERT INTO test_categories (name, slug, description, status, sort_order, created_at, updated_at)
             VALUES (?, ?, NULL, 'active', ?, NOW(), NOW())",
            [$name, $slug, $maxSort]
        );
        $createdCount++;
        $cache[$norm] = $id;
        return $id;
    }

    // ------------------------------------------------------------------
    // History & error report
    // ------------------------------------------------------------------
    public static function history(int $page, int $perPage, int $offset): array
    {
        $total = (int) (Database::fetchOne('SELECT COUNT(*) AS c FROM test_imports')['c'] ?? 0);
        $rows = Database::fetchAll(
            'SELECT ti.id, ti.filename, ti.file_type, ti.duplicate_strategy, ti.total_rows, ti.imported_count,
                    ti.updated_count, ti.skipped_count, ti.failed_count, ti.status, ti.created_at, ti.completed_at,
                    ti.uploaded_by_user_id, u.name AS uploaded_by_name,
                    (ti.errors IS NOT NULL) AS has_errors
             FROM test_imports ti
             LEFT JOIN users u ON u.id = ti.uploaded_by_user_id
             ORDER BY ti.id DESC
             LIMIT ' . (int) $perPage . ' OFFSET ' . (int) $offset
        );
        $labels = ['processing' => 'Processing', 'completed' => 'Completed', 'partial' => 'Completed with errors', 'failed' => 'Failed'];
        foreach ($rows as &$row) {
            $row['id'] = (int) $row['id'];
            $row['total_rows'] = (int) $row['total_rows'];
            $row['imported_count'] = (int) $row['imported_count'];
            $row['updated_count'] = (int) $row['updated_count'];
            $row['skipped_count'] = (int) $row['skipped_count'];
            $row['failed_count'] = (int) $row['failed_count'];
            $row['has_errors'] = (bool) $row['has_errors'];
            $row['status_label'] = $labels[(string) $row['status']] ?? ucfirst((string) $row['status']);
        }
        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    public static function errorReportCsv(int $importId): array
    {
        $import = Database::fetchOne('SELECT id, filename, errors FROM test_imports WHERE id = ?', [$importId]);
        if ($import === null) {
            throw new HttpException('Import record not found.', 404);
        }
        $entries = [];
        if (!empty($import['errors'])) {
            $decoded = json_decode((string) $import['errors'], true);
            if (is_array($decoded)) {
                $entries = $decoded;
            }
        }

        $fh = fopen('php://temp', 'r+');
        if ($fh === false) {
            throw new HttpException('Could not build the error report.', 500);
        }
        fwrite($fh, "\xEF\xBB\xBF");
        fputcsv($fh, ['Row', 'Outcome', 'Test Name', 'Test Code', 'Errors', 'Warnings', 'Duplicate / Existing Record'], ',', '"', '');
        foreach ($entries as $entry) {
            $outcome = (string) ($entry['outcome'] ?? '');
            fputcsv($fh, [
                $entry['row'] ?? '',
                self::OUTCOME_LABELS[$outcome] ?? ucfirst($outcome),
                $entry['name'] ?? '',
                $entry['code'] ?? '',
                implode('; ', (array) ($entry['errors'] ?? [])),
                implode('; ', (array) ($entry['warnings'] ?? [])),
                $entry['duplicate_match'] ?? '',
            ], ',', '"', '');
        }
        rewind($fh);
        $content = stream_get_contents($fh);
        fclose($fh);

        $base = preg_replace('/[^A-Za-z0-9._-]+/', '-', pathinfo((string) $import['filename'], PATHINFO_FILENAME) ?? 'import');
        return [
            'filename' => 'test-import-' . $importId . '-report' . ($base !== '' ? '-' . $base : '') . '.csv',
            'content' => $content === false ? '' : (string) $content,
        ];
    }
}
