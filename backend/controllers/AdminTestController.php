<?php

declare(strict_types=1);

class AdminTestController
{
    // -------------------- Categories --------------------
    public function categories(array $params = []): void
    {
        Auth::requirePermission('tests.view');
        Response::success(TestService::adminCategories());
    }

    public function categoryStore(array $params = []): void
    {
        $user = Auth::requirePermission('tests.manage');
        $input = Request::body();
        Validator::validateOrFail($input, [
            'name' => 'required|string|max:120',
            'slug' => 'max:140',
            'description' => 'max:2000',
            'status' => 'in:active,inactive',
            'sort_order' => 'integer',
        ]);
        $category = TestService::adminCategoryCreate($input);
        Audit::log((int) $user['id'], 'test_category.created', 'test_categories', $category['id']);
        Response::created($category, 'Test category created.');
    }

    public function categoryUpdate(array $params = []): void
    {
        $user = Auth::requirePermission('tests.manage');
        $id = (int) ($params['id'] ?? 0);
        $existing = TestService::adminCategoryFind($id);
        $input = Request::body();
        Validator::validateOrFail(array_merge([
            'name' => $existing['name'],
            'slug' => $existing['slug'],
            'description' => $existing['description'] ?? '',
            'status' => $existing['status'],
            'sort_order' => $existing['sort_order'],
        ], $input), [
            'name' => 'required|string|max:120',
            'slug' => 'max:140',
            'description' => 'max:2000',
            'status' => 'in:active,inactive',
            'sort_order' => 'integer',
        ]);
        $category = TestService::adminCategoryUpdate($id, $input);
        Audit::log((int) $user['id'], 'test_category.updated', 'test_categories', $id);
        Response::success($category, 'Test category updated.');
    }

    public function categoryDelete(array $params = []): void
    {
        $user = Auth::requirePermission('tests.manage');
        $id = (int) ($params['id'] ?? 0);
        TestService::adminCategoryDelete($id);
        Audit::log((int) $user['id'], 'test_category.deleted', 'test_categories', $id);
        Response::success(null, 'Test category deleted.');
    }

    // -------------------- Tests --------------------
    private const INTERNAL_PRICING_FIELDS = [
        'net_amount', 'markup_percent', 'profit_amount', 'profit_margin_percent',
        'pricing_status', 'pricing_status_label',
    ];

    private const PRICING_INPUT_KEYS = ['net_amount', 'standard_amount', 'markup_percent', 'selling_amount', 'price'];

    private function stripInternalPricing(array $row): array
    {
        if (Auth::hasPermission('pricing.view')) {
            return $row;
        }
        foreach (self::INTERNAL_PRICING_FIELDS as $field) {
            unset($row[$field]);
        }
        return $row;
    }

    private function assertCanChangePricing(array $input): void
    {
        foreach (self::PRICING_INPUT_KEYS as $key) {
            if (array_key_exists($key, $input)) {
                Auth::requirePermission('pricing.manage');
                return;
            }
        }
    }

    private function validateTestPayload(array $input): void
    {
        Validator::validateOrFail($input, [
            'category_id' => 'required|integer',
            'code' => 'required|string|max:40|regex:/^[A-Za-z0-9_-]+$/',
            'name' => 'required|string|max:150',
            'description' => 'max:5000',
            'what_it_does' => 'max:5000',
            'why_it_is_done' => 'max:5000',
            'how_it_is_done' => 'max:5000',
            'sample_type' => 'required|string|max:100',
            'sample_requirements' => 'max:2000',
            'preparation_instructions' => 'max:5000',
            'report_turnaround_hours' => 'required|integer|min:1|max:720',
            'price' => 'numeric',
            'selling_amount' => 'numeric',
            'net_amount' => 'numeric',
            'standard_amount' => 'numeric',
            'markup_percent' => 'numeric',
            'home_collection_available' => 'boolean',
            'is_popular' => 'boolean',
            'status' => 'in:active,inactive',
        ]);
        $errors = [];
        foreach (['price' => 'Price', 'selling_amount' => 'Selling amount'] as $key => $label) {
            if (isset($input[$key]) && $input[$key] !== '' && (!is_numeric($input[$key]) || (float) $input[$key] < 0 || (float) $input[$key] > 1000000)) {
                $errors[$key] = $label . ' must be between 0 and 1,000,000.';
            }
        }
        if (isset($input['net_amount']) && $input['net_amount'] !== '' && (!is_numeric($input['net_amount']) || (float) $input['net_amount'] < 0 || (float) $input['net_amount'] > 1000000)) {
            $errors['net_amount'] = 'Net amount must be between 0 and 1,000,000.';
        }
        if (isset($input['standard_amount']) && $input['standard_amount'] !== '' && (!is_numeric($input['standard_amount']) || (float) $input['standard_amount'] < 0 || (float) $input['standard_amount'] > 1000000)) {
            $errors['standard_amount'] = 'Standard amount must be between 0 and 1,000,000.';
        }
        if (isset($input['markup_percent']) && $input['markup_percent'] !== '' && (!is_numeric($input['markup_percent']) || (float) $input['markup_percent'] < 0 || (float) $input['markup_percent'] > 1000)) {
            $errors['markup_percent'] = 'Markup percentage must be between 0 and 1000.';
        }
        if ($errors !== []) {
            throw new HttpException('Please correct the highlighted pricing fields.', 422, $errors);
        }
    }

    public function tests(array $params = []): void
    {
        Auth::requirePermission('tests.view');
        [$page, $perPage, $offset] = Pagination::params(15);
        $result = TestService::adminTests(Request::query(), $page, $perPage, $offset);
        $items = array_map(fn (array $row): array => $this->stripInternalPricing($row), $result['items']);
        Response::paginated($items, $result['pagination']);
    }

    public function testShow(array $params = []): void
    {
        Auth::requirePermission('tests.view');
        Response::success($this->stripInternalPricing(TestService::adminTestFind((int) ($params['id'] ?? 0))));
    }

    public function testStore(array $params = []): void
    {
        $user = Auth::requirePermission('tests.manage');
        $input = Request::body();
        $this->assertCanChangePricing($input);
        $this->validateTestPayload($input);
        $test = TestService::adminTestCreate($input);
        Audit::log((int) $user['id'], 'test.created', 'tests', $test['id'], [
            'code' => $test['code'],
            'price' => $test['price'] ?? null,
            'net_amount' => $test['net_amount'] ?? null,
            'pricing_status' => $test['pricing_status'] ?? null,
        ]);
        Response::created($this->stripInternalPricing($test), 'Test created.');
    }

    public function testUpdate(array $params = []): void
    {
        $user = Auth::requirePermission('tests.manage');
        $id = (int) ($params['id'] ?? 0);
        $existing = TestService::adminTestFind($id);
        $input = Request::body();
        $this->assertCanChangePricing($input);
        $merged = array_merge([
            'category_id' => $existing['category_id'],
            'code' => $existing['code'],
            'name' => $existing['name'],
            'description' => $existing['description'] ?? '',
            'sample_type' => $existing['sample_type'],
            'preparation_instructions' => $existing['preparation_instructions'] ?? '',
            'report_turnaround_hours' => $existing['report_turnaround_hours'],
            'price' => $existing['price'],
            'home_collection_available' => (int) $existing['home_collection_available'],
            'is_popular' => (int) $existing['is_popular'],
            'status' => $existing['status'],
        ], $input);
        $this->validateTestPayload($merged);
        $test = TestService::adminTestUpdate($id, $input);
        Audit::log((int) $user['id'], 'test.updated', 'tests', $id, [
            'code' => $test['code'],
            'price' => $test['price'] ?? null,
            'net_amount' => $test['net_amount'] ?? null,
            'markup_percent' => $test['markup_percent'] ?? null,
            'pricing_status' => $test['pricing_status'] ?? null,
        ]);
        Response::success($this->stripInternalPricing($test), 'Test updated.');
    }

    public function bulkPricing(array $params = []): void
    {
        $user = Auth::requirePermission('pricing.manage');
        $input = Request::body();
        $ids = $input['ids'] ?? [];
        if (!is_array($ids)) {
            throw new HttpException('Selected tests must be a list.', 422, ['ids' => 'Invalid test selection.']);
        }
        if (!isset($input['markup_percent']) || !is_numeric($input['markup_percent'])) {
            throw new HttpException('Enter a valid markup percentage.', 422, ['markup_percent' => 'Markup percentage is required.']);
        }
        $result = TestService::adminBulkPricing($ids, round((float) $input['markup_percent'], 2), $user);
        Audit::log((int) $user['id'], 'tests.bulk_pricing', 'tests', null, [
            'markup_percent' => round((float) $input['markup_percent'], 2),
            'updated' => array_column($result['updated'], 'id'),
            'skipped' => array_column($result['skipped'], 'id'),
        ]);
        $message = sprintf(
            'Pricing updated for %d test(s)%s.',
            $result['updated_count'],
            $result['skipped_count'] > 0 ? '; ' . $result['skipped_count'] . ' skipped' : ''
        );
        Response::success($result, $message);
    }

    public function testDelete(array $params = []): void
    {
        $user = Auth::requirePermission('tests.manage');
        $id = (int) ($params['id'] ?? 0);
        TestService::adminTestDelete($id);
        Audit::log((int) $user['id'], 'test.deleted', 'tests', $id);
        Response::success(null, 'Test deleted.');
    }

    // -------------------- Packages --------------------
    private function validatePackagePayload(array $input): void
    {
        Validator::validateOrFail($input, [
            'name' => 'required|string|max:150',
            'slug' => 'max:160',
            'description' => 'max:5000',
            'price' => 'nullable|numeric',
            'report_turnaround_hours' => 'nullable|integer|min:1|max:720',
            'home_collection_available' => 'boolean',
            'is_popular' => 'boolean',
            'status' => 'in:draft,active,inactive',
            'test_ids' => 'array',
        ]);
        $isDraft = ($input['status'] ?? 'active') === 'draft';
        if ($isDraft && isset($input['price']) && $input['price'] !== '') {
            throw new HttpException('Draft packages must not have a public price.', 422, ['price' => 'Leave draft package price blank.']);
        }
        if (!$isDraft && (!isset($input['price']) || $input['price'] === '')) {
            throw new HttpException('Price is required before a package can be activated or set inactive.', 422, ['price' => 'Enter an approved package price.']);
        }
        if (!$isDraft && (!isset($input['report_turnaround_hours']) || $input['report_turnaround_hours'] === '')) {
            throw new HttpException('Report turnaround is required before a package can be activated or set inactive.', 422, ['report_turnaround_hours' => 'Enter an approved turnaround.']);
        }
        if (array_key_exists('test_ids', $input) && !is_array($input['test_ids'])) {
            throw new HttpException('Selected tests must be a list.', 422, ['test_ids' => 'Invalid test list.']);
        }
        if (!$isDraft && isset($input['price']) && (!is_numeric($input['price']) || (float) $input['price'] <= 0 || (float) $input['price'] > 1000000)) {
            throw new HttpException('Package price must be greater than 0 and no more than 1,000,000.', 422, ['price' => 'Enter the required positive formula price.']);
        }
        if (!$isDraft && isset($input['test_ids']) && is_array($input['test_ids'])) {
            $expectedPrice = TestService::calculatePackagePrice($input['test_ids']);
            if (!isset($input['price']) || abs((float) $input['price'] - $expectedPrice) >= 0.01) {
                throw new HttpException(
                    sprintf('Package price must equal 10%% off the included test price total (₹%.2f).', $expectedPrice),
                    422,
                    ['price' => sprintf('Required formula result: ₹%.2f (included test price sum × 0.90, rounded to 2 decimals).', $expectedPrice)]
                );
            }
        }
    }

    public function packages(array $params = []): void
    {
        Auth::requirePermission('tests.view');
        Response::success(TestService::adminPackages());
    }

    public function packageShow(array $params = []): void
    {
        Auth::requirePermission('tests.view');
        Response::success(TestService::adminPackageFind((int) ($params['id'] ?? 0)));
    }

    public function packageStore(array $params = []): void
    {
        $user = Auth::requirePermission('tests.manage');
        $input = Request::body();
        if (!isset($input['test_ids'])) {
            $input['test_ids'] = [];
        }
        $this->validatePackagePayload($input);
        $package = TestService::adminPackageCreate($input);
        Audit::log((int) $user['id'], 'test_package.created', 'test_packages', $package['id']);
        Response::created($package, 'Test package created.');
    }

    public function packageUpdate(array $params = []): void
    {
        $user = Auth::requirePermission('tests.manage');
        $id = (int) ($params['id'] ?? 0);
        $existing = TestService::adminPackageFind($id);
        $input = Request::body();
        $merged = array_merge([
            'name' => $existing['name'],
            'slug' => $existing['slug'],
            'description' => $existing['description'] ?? '',
            'price' => $existing['price'],
            'report_turnaround_hours' => $existing['report_turnaround_hours'],
            'home_collection_available' => (int) $existing['home_collection_available'],
            'is_popular' => (int) $existing['is_popular'],
            'status' => $existing['status'],
            'test_ids' => array_map(static fn (array $item): int => (int) $item['id'], $existing['items'] ?? []),
        ], $input);
        $this->validatePackagePayload($merged);
        if ($existing['status'] === 'draft' && ($merged['status'] ?? 'draft') === 'active' && (float) ($merged['price'] ?? 0) <= 0) {
            throw new HttpException('An unpriced draft requires a positive approved price before activation.', 422, ['price' => 'Enter a positive approved price before activation.']);
        }
        $package = TestService::adminPackageUpdate($id, $input);
        Audit::log((int) $user['id'], 'test_package.updated', 'test_packages', $id);
        Response::success($package, 'Test package updated.');
    }

    public function packageDelete(array $params = []): void
    {
        $user = Auth::requirePermission('tests.manage');
        $id = (int) ($params['id'] ?? 0);
        TestService::adminPackageDelete($id);
        Audit::log((int) $user['id'], 'test_package.deleted', 'test_packages', $id);
        Response::success(null, 'Test package deleted.');
    }

    public function packageSeedCancerRelated(array $params = []): void
    {
        $user = Auth::requirePermission('tests.manage');
        $input = Request::body();
        $mode = (string) ($input['mode'] ?? 'dry_run');
        if (!in_array($mode, ['dry_run', 'apply'], true)) {
            throw new HttpException('Invalid mode.', 422, ['mode' => 'Mode must be dry_run or apply.']);
        }
        $apply = $mode === 'apply';
        $dbName = trim((string) ($input['db_name'] ?? ''));
        $result = TestService::seedCancerRelatedPackage($apply, $dbName);
        Audit::log((int) $user['id'], $apply ? 'test_package.seed_apply' : 'test_package.seed_dry_run', 'test_packages', null, [
            'slug' => $result['slug'] ?? null,
            'mode' => $result['mode'] ?? $mode,
            'changed' => $result['changed'] ?? false,
        ]);
        Response::success($result, $result['message'] ?: 'Seeder completed.');
    }

    public function seeders(array $params = []): void
    {
        Auth::requireRole(['super_admin']);
        Response::success(TestService::listSeeders());
    }

    public function seederRun(array $params = []): void
    {
        $user = Auth::requireRole(['super_admin']);
        $input = Request::body();
        $seederId = (string) ($input['seeder_id'] ?? '');
        $mode = (string) ($input['mode'] ?? 'dry_run');
        if (!in_array($mode, ['dry_run', 'apply'], true)) {
            throw new HttpException('Invalid mode.', 422, ['mode' => 'Mode must be dry_run or apply.']);
        }
        $apply = $mode === 'apply';
        $dbName = trim((string) ($input['db_name'] ?? ''));
        $result = TestService::runSeeder($seederId, $apply, $dbName);
        Audit::log((int) $user['id'], $apply ? 'seeder.apply' : 'seeder.dry_run', 'test_packages', null, [
            'seeder_id' => $seederId,
            'slug' => $result['slug'] ?? null,
            'changed' => $result['changed'] ?? false,
        ]);
        Response::success($result, $result['message'] ?: 'Seeder completed.');
    }

    // -------------------- Time slots --------------------
    public function timeSlots(array $params = []): void
    {
        Auth::requirePermission('settings.view');
        Response::success(SettingsService::adminTimeSlots());
    }

    public function timeSlotStore(array $params = []): void
    {
        $user = Auth::requirePermission('settings.manage');
        $slot = SettingsService::slotCreate(Request::body());
        Audit::log((int) $user['id'], 'time_slot.created', 'time_slots', $slot['id']);
        Response::created($slot, 'Time slot created.');
    }

    public function timeSlotUpdate(array $params = []): void
    {
        $user = Auth::requirePermission('settings.manage');
        $id = (int) ($params['id'] ?? 0);
        $slot = SettingsService::slotUpdate($id, Request::body());
        Audit::log((int) $user['id'], 'time_slot.updated', 'time_slots', $id);
        Response::success($slot, 'Time slot updated.');
    }

    public function timeSlotDelete(array $params = []): void
    {
        $user = Auth::requirePermission('settings.manage');
        $id = (int) ($params['id'] ?? 0);
        SettingsService::slotDelete($id);
        Audit::log((int) $user['id'], 'time_slot.deleted', 'time_slots', $id);
        Response::success(null, 'Time slot deleted.');
    }
}
