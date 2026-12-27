<?php

declare(strict_types=1);

class TestService
{
    public static function slugify(string $value): string
    {
        $slug = strtolower(trim($value));
        $slug = preg_replace('/[^a-z0-9]+/', '-', $slug) ?? '';
        return trim($slug, '-');
    }

    // ------------------------------------------------------------------
    // Public catalogue
    // ------------------------------------------------------------------
    public static function publicCategories(): array
    {
        return Database::fetchAll(
            'SELECT c.id, c.name, c.slug, c.description, c.sort_order,
                    (SELECT COUNT(*) FROM tests t WHERE t.category_id = c.id AND t.status = "active" AND t.deleted_at IS NULL) AS test_count
             FROM test_categories c
             WHERE c.status = "active" AND c.deleted_at IS NULL
             ORDER BY c.sort_order ASC, c.name ASC'
        );
    }

    public static function publicTests(array $filters, int $page, int $perPage, int $offset): array
    {
        $where = ["t.status = 'active'", 't.deleted_at IS NULL', "c.status = 'active'", 'c.deleted_at IS NULL'];
        $params = [];

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $where[] = '(t.name LIKE ? OR t.code LIKE ? OR t.description LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like);
        }

        $category = $filters['category'] ?? null;
        if ($category !== null && $category !== '') {
            if (ctype_digit((string) $category)) {
                $where[] = 't.category_id = ?';
                $params[] = (int) $category;
            } else {
                $where[] = 'c.slug = ?';
                $params[] = (string) $category;
            }
        }

        if (!empty($filters['popular'])) {
            $where[] = 't.is_popular = 1';
        }
        if (!empty($filters['home_collection'])) {
            $where[] = 't.home_collection_available = 1';
        }

        $sort = (string) ($filters['sort'] ?? 'popular');
        $orderBy = match ($sort) {
            'name' => 't.name ASC',
            'price_asc' => 't.price ASC',
            'price_desc' => 't.price DESC',
            default => 't.is_popular DESC, t.name ASC',
        };

        $whereSql = implode(' AND ', $where);
        $countRow = Database::fetchOne(
            "SELECT COUNT(*) AS c
             FROM tests t JOIN test_categories c ON c.id = t.category_id
             WHERE {$whereSql}",
            $params
        );
        $total = (int) ($countRow['c'] ?? 0);

        $rows = Database::fetchAll(
            "SELECT t.id, t.category_id, c.name AS category_name, c.slug AS category_slug,
                    t.code, t.name, t.description, t.sample_type, t.sample_requirements, t.preparation_instructions,
                    t.report_turnaround_hours, t.price, t.standard_amount, t.discount_amount, t.discount_percent,
                    t.home_collection_available, t.is_popular
             FROM tests t
             JOIN test_categories c ON c.id = t.category_id
             WHERE {$whereSql}
             ORDER BY {$orderBy}
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );
        $rows = array_map(static fn (array $row): array => array_merge($row, PricingService::publicRow($row)), $rows);

        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    public static function publicTest(int $id): array
    {
        $test = Database::fetchOne(
            "SELECT t.id, t.category_id, c.name AS category_name, c.slug AS category_slug,
                    t.code, t.name, t.description, t.what_it_does, t.why_it_is_done, t.how_it_is_done,
                    t.sample_type, t.sample_requirements, t.preparation_instructions,
                    t.report_turnaround_hours, t.price, t.standard_amount, t.discount_amount, t.discount_percent,
                    t.home_collection_available, t.is_popular, t.status
             FROM tests t
             JOIN test_categories c ON c.id = t.category_id
             WHERE t.id = ? AND t.status = 'active' AND t.deleted_at IS NULL",
            [$id]
        );
        if ($test === null) {
            throw new HttpException('Test not found.', 404);
        }
        $test = array_merge($test, PricingService::publicRow($test));
        $test['packages'] = Database::fetchAll(
            "SELECT p.id, p.name, p.slug, p.price
             FROM test_package_items tpi
             JOIN test_packages p ON p.id = tpi.package_id
              WHERE tpi.test_id = ? AND tpi.deleted_at IS NULL AND p.status = 'active'
                AND p.price IS NOT NULL AND p.report_turnaround_hours IS NOT NULL AND p.deleted_at IS NULL",
            [$id]
        );
        return $test;
    }

    private static function attachPackageItems(array $packages): array
    {
        if ($packages === []) {
            return $packages;
        }
        $ids = array_map(static fn ($p) => (int) $p['id'], $packages);
        $placeholders = implode(',', array_fill(0, count($ids), '?'));
        $items = Database::fetchAll(
            "SELECT tpi.package_id, t.id, t.code, t.name, t.sample_type, t.price, t.standard_amount,
                    t.discount_amount, t.discount_percent, c.name AS category_name
             FROM test_package_items tpi
             JOIN tests t ON t.id = tpi.test_id
             JOIN test_categories c ON c.id = t.category_id
             WHERE tpi.package_id IN ({$placeholders}) AND tpi.deleted_at IS NULL AND t.deleted_at IS NULL
             ORDER BY t.name ASC",
            $ids
        );
        $grouped = [];
        foreach ($items as $item) {
            $packageId = (int) $item['package_id'];
            unset($item['package_id']);
            $grouped[$packageId][] = array_merge($item, PricingService::publicRow($item));
        }
        foreach ($packages as &$package) {
            $package['items'] = $grouped[(int) $package['id']] ?? [];
            $package['test_count'] = count($package['items']);
        }
        return $packages;
    }

    public static function publicPackages(): array
    {
        $packages = Database::fetchAll(
            "SELECT id, name, slug, description, price, report_turnaround_hours, home_collection_available, is_popular
             FROM test_packages
              WHERE status = 'active' AND price IS NOT NULL AND report_turnaround_hours IS NOT NULL AND deleted_at IS NULL
             ORDER BY is_popular DESC, name ASC"
        );
        return self::attachPackageItems($packages);
    }

    public static function publicPackage(int|string $idOrSlug): array
    {
        if (ctype_digit((string) $idOrSlug)) {
            $package = Database::fetchOne(
                "SELECT id, name, slug, description, price, report_turnaround_hours, home_collection_available, is_popular, status
                 FROM test_packages WHERE id = ? AND status = 'active'
                   AND price IS NOT NULL AND report_turnaround_hours IS NOT NULL AND deleted_at IS NULL",
                [(int) $idOrSlug]
            );
        } else {
            $package = Database::fetchOne(
                "SELECT id, name, slug, description, price, report_turnaround_hours, home_collection_available, is_popular, status
                 FROM test_packages WHERE slug = ? AND status = 'active'
                   AND price IS NOT NULL AND report_turnaround_hours IS NOT NULL AND deleted_at IS NULL",
                [(string) $idOrSlug]
            );
        }
        if ($package === null) {
            throw new HttpException('Test package not found.', 404);
        }
        $withItems = self::attachPackageItems([$package]);
        return $withItems[0];
    }

    public static function publicFaqs(): array
    {
        return Database::fetchAll(
            "SELECT id, question, answer, category
             FROM faqs
             WHERE status = 'active' AND deleted_at IS NULL
             ORDER BY sort_order ASC, id ASC"
        );
    }

    // ------------------------------------------------------------------
    // Admin: categories
    // ------------------------------------------------------------------
    public static function adminCategories(): array
    {
        return Database::fetchAll(
            'SELECT c.id, c.name, c.slug, c.description, c.status, c.sort_order,
                    (SELECT COUNT(*) FROM tests t WHERE t.category_id = c.id AND t.deleted_at IS NULL) AS test_count
             FROM test_categories c
             WHERE c.deleted_at IS NULL
             ORDER BY c.sort_order ASC, c.name ASC'
        );
    }

    public static function adminCategoryFind(int $id): array
    {
        $row = Database::fetchOne('SELECT * FROM test_categories WHERE id = ? AND deleted_at IS NULL', [$id]);
        if ($row === null) {
            throw new HttpException('Test category not found.', 404);
        }
        return $row;
    }

    public static function adminCategoryCreate(array $input): array
    {
        $slug = self::slugify((string) ($input['slug'] ?? $input['name'] ?? ''));
        if ($slug === '') {
            throw new HttpException('Category slug could not be generated.', 422, ['name' => 'Enter a valid category name.']);
        }
        $exists = Database::fetchOne('SELECT id FROM test_categories WHERE slug = ?', [$slug]);
        if ($exists !== null) {
            throw new HttpException('A category with this slug already exists.', 422, ['name' => 'A category with this name already exists.']);
        }
        $id = Database::insert(
            'INSERT INTO test_categories (name, slug, description, status, sort_order, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, NOW(), NOW())',
            [
                $input['name'],
                $slug,
                $input['description'] ?? null,
                $input['status'] ?? 'active',
                (int) ($input['sort_order'] ?? 0),
            ]
        );
        return self::adminCategoryFind($id);
    }

    public static function adminCategoryUpdate(int $id, array $input): array
    {
        $category = self::adminCategoryFind($id);
        $name = $input['name'] ?? $category['name'];
        $slug = isset($input['slug']) && $input['slug'] !== '' ? self::slugify((string) $input['slug']) : (string) $category['slug'];
        $exists = Database::fetchOne('SELECT id FROM test_categories WHERE slug = ? AND id <> ?', [$slug, $id]);
        if ($exists !== null) {
            throw new HttpException('A category with this slug already exists.', 422, ['slug' => 'Slug already in use.']);
        }
        Database::execute(
            'UPDATE test_categories SET name = ?, slug = ?, description = ?, status = ?, sort_order = ?, updated_at = NOW() WHERE id = ?',
            [
                $name,
                $slug,
                $input['description'] ?? $category['description'],
                $input['status'] ?? $category['status'],
                (int) ($input['sort_order'] ?? $category['sort_order']),
                $id,
            ]
        );
        return self::adminCategoryFind($id);
    }

    public static function adminCategoryDelete(int $id): void
    {
        self::adminCategoryFind($id);
        $activeTests = Database::fetchOne(
            'SELECT COUNT(*) AS c FROM tests WHERE category_id = ? AND deleted_at IS NULL',
            [$id]
        );
        if ((int) ($activeTests['c'] ?? 0) > 0) {
            throw new HttpException('This category still has tests assigned to it. Move or remove those tests first.', 409);
        }
        Database::execute('UPDATE test_categories SET deleted_at = NOW(), status = "inactive", updated_at = NOW() WHERE id = ?', [$id]);
    }

    // ------------------------------------------------------------------
    // Admin: tests
    // ------------------------------------------------------------------
    public static function adminTests(array $filters, int $page, int $perPage, int $offset): array
    {
        $where = ['t.deleted_at IS NULL'];
        $params = [];

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $where[] = '(t.name LIKE ? OR t.code LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like);
        }
        if (!empty($filters['category_id'])) {
            $where[] = 't.category_id = ?';
            $params[] = (int) $filters['category_id'];
        }
        if (!empty($filters['status'])) {
            $where[] = 't.status = ?';
            $params[] = (string) $filters['status'];
        }
        $pricingStatus = (string) ($filters['pricing_status'] ?? '');
        if ($pricingStatus !== '' && in_array($pricingStatus, ['valid', 'below_minimum_margin', 'incomplete'], true)) {
            $where[] = 't.pricing_status = ?';
            $params[] = $pricingStatus;
        }
        if (!empty($filters['margin_below'])) {
            $where[] = "t.pricing_status = 'below_minimum_margin'";
        }
        if (!empty($filters['no_discount'])) {
            $where[] = '(t.discount_amount IS NULL OR t.discount_amount <= 0)';
        }
        if (!empty($filters['above_standard'])) {
            $where[] = '(t.standard_amount IS NOT NULL AND t.standard_amount > 0 AND t.price > t.standard_amount)';
        }
        if (!empty($filters['pricing_issues'])) {
            $where[] = "t.pricing_status <> 'valid'";
        }

        $sort = (string) ($filters['sort'] ?? 'id_desc');
        $orderBy = match ($sort) {
            'name' => 't.name ASC',
            'price_asc' => 't.price ASC',
            'price_desc' => 't.price DESC',
            'margin_asc' => 't.profit_margin_percent IS NULL, t.profit_margin_percent ASC',
            'margin_desc' => 't.profit_margin_percent IS NULL, t.profit_margin_percent DESC',
            'discount_desc' => 't.discount_percent IS NULL, t.discount_percent DESC',
            default => 't.id DESC',
        };

        $whereSql = implode(' AND ', $where);
        $total = (int) (Database::fetchOne(
            "SELECT COUNT(*) AS c FROM tests t WHERE {$whereSql}",
            $params
        )['c'] ?? 0);

        $rows = Database::fetchAll(
            "SELECT t.*, c.name AS category_name
             FROM tests t
             JOIN test_categories c ON c.id = t.category_id
             WHERE {$whereSql}
             ORDER BY {$orderBy}
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );
        $rows = array_map(static fn (array $row): array => PricingService::adminRow($row), $rows);

        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    public static function adminTestFind(int $id): array
    {
        $row = Database::fetchOne(
            'SELECT t.*, c.name AS category_name
             FROM tests t JOIN test_categories c ON c.id = t.category_id
             WHERE t.id = ? AND t.deleted_at IS NULL',
            [$id]
        );
        if ($row === null) {
            throw new HttpException('Test not found.', 404);
        }
        return PricingService::adminRow($row);
    }

    private static function pricingInputFromRequest(array $input, ?array $existing = null): array
    {
        $computeInput = [
            'net_amount' => array_key_exists('net_amount', $input) ? $input['net_amount'] : ($existing['net_amount'] ?? null),
            'standard_amount' => array_key_exists('standard_amount', $input) ? $input['standard_amount'] : ($existing['standard_amount'] ?? null),
            'markup_percent' => array_key_exists('markup_percent', $input) ? $input['markup_percent'] : ($existing['markup_percent'] ?? PricingService::DEFAULT_MARKUP_PERCENT),
        ];
        $sellingProvided = null;
        if (array_key_exists('selling_amount', $input)) {
            $sellingProvided = $input['selling_amount'];
        } elseif (array_key_exists('price', $input)) {
            $sellingProvided = $input['price'];
        }
        $computeInput['existing_selling'] = $existing['price'] ?? null;
        if ($sellingProvided !== null && $sellingProvided !== '') {
            $computeInput['selling_amount'] = $sellingProvided;
        }
        return $computeInput;
    }

    public static function adminTestCreate(array $input): array
    {
        $code = strtoupper(trim((string) $input['code']));
        $exists = Database::fetchOne('SELECT id FROM tests WHERE code = ?', [$code]);
        if ($exists !== null) {
            throw new HttpException('A test with this code already exists.', 422, ['code' => 'Test code must be unique.']);
        }
        self::adminCategoryFind((int) $input['category_id']);

        $status = (string) ($input['status'] ?? 'active');
        $computed = PricingService::compute(self::pricingInputFromRequest($input));
        PricingService::assertSavable($computed, null, $status, $input);
        $pricing = PricingService::storageColumns($computed);

        $id = Database::insert(
            'INSERT INTO tests (category_id, code, name, description, what_it_does, why_it_is_done, how_it_is_done,
                sample_type, sample_requirements, preparation_instructions,
                report_turnaround_hours, price, net_amount, standard_amount, markup_percent, profit_amount,
                profit_margin_percent, discount_amount, discount_percent, pricing_status,
                home_collection_available, is_popular, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [
                (int) $input['category_id'],
                $code,
                $input['name'],
                $input['description'] ?? null,
                $input['what_it_does'] ?? null,
                $input['why_it_is_done'] ?? null,
                $input['how_it_is_done'] ?? null,
                $input['sample_type'],
                $input['sample_requirements'] ?? null,
                $input['preparation_instructions'] ?? null,
                (int) ($input['report_turnaround_hours'] ?? 24),
                $pricing['price'],
                $pricing['net_amount'],
                $pricing['standard_amount'],
                $pricing['markup_percent'],
                $pricing['profit_amount'],
                $pricing['profit_margin_percent'],
                $pricing['discount_amount'],
                $pricing['discount_percent'],
                $pricing['pricing_status'],
                !empty($input['home_collection_available']) ? 1 : 0,
                !empty($input['is_popular']) ? 1 : 0,
                $status,
            ]
        );
        return self::adminTestFind($id);
    }

    public static function adminTestUpdate(int $id, array $input): array
    {
        $test = self::adminTestFind($id);
        $code = strtoupper(trim((string) ($input['code'] ?? $test['code'])));
        $exists = Database::fetchOne('SELECT id FROM tests WHERE code = ? AND id <> ?', [$code, $id]);
        if ($exists !== null) {
            throw new HttpException('A test with this code already exists.', 422, ['code' => 'Test code must be unique.']);
        }
        if (isset($input['category_id'])) {
            self::adminCategoryFind((int) $input['category_id']);
        }

        $status = (string) ($input['status'] ?? $test['status']);
        $computed = PricingService::compute(self::pricingInputFromRequest($input, $test));
        PricingService::assertSavable($computed, $test, $status, $input);
        $pricing = PricingService::storageColumns($computed);

        Database::execute(
            'UPDATE tests SET category_id = ?, code = ?, name = ?, description = ?, what_it_does = ?, why_it_is_done = ?, how_it_is_done = ?,
                sample_type = ?, sample_requirements = ?,
                preparation_instructions = ?, report_turnaround_hours = ?, price = ?, net_amount = ?, standard_amount = ?,
                markup_percent = ?, profit_amount = ?, profit_margin_percent = ?, discount_amount = ?, discount_percent = ?,
                pricing_status = ?, home_collection_available = ?, is_popular = ?, status = ?, updated_at = NOW()
             WHERE id = ?',
            [
                (int) ($input['category_id'] ?? $test['category_id']),
                $code,
                $input['name'] ?? $test['name'],
                array_key_exists('description', $input) ? $input['description'] : $test['description'],
                array_key_exists('what_it_does', $input) ? $input['what_it_does'] : ($test['what_it_does'] ?? null),
                array_key_exists('why_it_is_done', $input) ? $input['why_it_is_done'] : ($test['why_it_is_done'] ?? null),
                array_key_exists('how_it_is_done', $input) ? $input['how_it_is_done'] : ($test['how_it_is_done'] ?? null),
                $input['sample_type'] ?? $test['sample_type'],
                array_key_exists('sample_requirements', $input) ? $input['sample_requirements'] : ($test['sample_requirements'] ?? null),
                array_key_exists('preparation_instructions', $input) ? $input['preparation_instructions'] : $test['preparation_instructions'],
                (int) ($input['report_turnaround_hours'] ?? $test['report_turnaround_hours']),
                $pricing['price'],
                $pricing['net_amount'],
                $pricing['standard_amount'],
                $pricing['markup_percent'],
                $pricing['profit_amount'],
                $pricing['profit_margin_percent'],
                $pricing['discount_amount'],
                $pricing['discount_percent'],
                $pricing['pricing_status'],
                array_key_exists('home_collection_available', $input) ? (!empty($input['home_collection_available']) ? 1 : 0) : (int) $test['home_collection_available'],
                array_key_exists('is_popular', $input) ? (!empty($input['is_popular']) ? 1 : 0) : (int) $test['is_popular'],
                $status,
                $id,
            ]
        );
        return self::adminTestFind($id);
    }

    public static function adminBulkPricing(array $ids, float $markupPercent, array $actor): array
    {
        $ids = array_values(array_unique(array_map('intval', $ids)));
        if ($ids === []) {
            throw new HttpException('Select at least one test to update.', 422, ['ids' => 'Select at least one test.']);
        }
        if (count($ids) > 500) {
            throw new HttpException('Select up to 500 tests at a time.', 422, ['ids' => 'Too many tests selected.']);
        }
        if ($markupPercent < 0 || $markupPercent > 1000) {
            throw new HttpException('Markup percentage must be between 0 and 1000.', 422, ['markup_percent' => 'Enter a valid markup percentage.']);
        }

        return Database::transaction(function () use ($ids, $markupPercent, $actor): array {
            $updated = [];
            $skipped = [];
            foreach ($ids as $id) {
                $test = Database::fetchOne('SELECT * FROM tests WHERE id = ? AND deleted_at IS NULL', [$id]);
                if ($test === null) {
                    $skipped[] = ['id' => $id, 'name' => null, 'code' => null, 'reason' => 'Test not found'];
                    continue;
                }
                if ($test['net_amount'] === null || (float) $test['net_amount'] <= 0) {
                    $skipped[] = ['id' => $id, 'name' => $test['name'], 'code' => $test['code'], 'reason' => 'Net amount missing'];
                    continue;
                }
                $computed = PricingService::compute([
                    'net_amount' => $test['net_amount'],
                    'standard_amount' => $test['standard_amount'],
                    'markup_percent' => $markupPercent,
                ]);
                if ($computed['pricing_status'] !== 'valid') {
                    $skipped[] = ['id' => $id, 'name' => $test['name'], 'code' => $test['code'], 'reason' => 'Profit margin below 20%'];
                    continue;
                }
                $pricing = PricingService::storageColumns($computed);
                Database::execute(
                    'UPDATE tests SET price = ?, net_amount = ?, standard_amount = ?, markup_percent = ?, profit_amount = ?,
                        profit_margin_percent = ?, discount_amount = ?, discount_percent = ?, pricing_status = ?, updated_at = NOW()
                     WHERE id = ?',
                    [
                        $pricing['price'],
                        $pricing['net_amount'],
                        $pricing['standard_amount'],
                        $pricing['markup_percent'],
                        $pricing['profit_amount'],
                        $pricing['profit_margin_percent'],
                        $pricing['discount_amount'],
                        $pricing['discount_percent'],
                        $pricing['pricing_status'],
                        $id,
                    ]
                );
                $updated[] = [
                    'id' => $id,
                    'name' => $test['name'],
                    'code' => $test['code'],
                    'selling_amount' => $computed['selling_amount'],
                    'profit_margin_percent' => $computed['profit_margin_percent'],
                ];
            }
            return [
                'updated' => $updated,
                'skipped' => $skipped,
                'updated_count' => count($updated),
                'skipped_count' => count($skipped),
            ];
        });
    }

    /**
     * Re-price a cart client-side selection against current catalogue prices and availability.
     */
    public static function publicCartQuote(array $testIds, array $packageIds): array
    {
        $testIds = array_values(array_unique(array_map('intval', $testIds)));
        $packageIds = array_values(array_unique(array_map('intval', $packageIds)));
        $items = [];
        $missing = [];

        if ($testIds !== []) {
            $placeholders = implode(',', array_fill(0, count($testIds), '?'));
            $rows = Database::fetchAll(
                "SELECT t.id, t.code, t.name, t.sample_type, t.report_turnaround_hours, t.price, t.standard_amount,
                        t.discount_amount, t.discount_percent, t.home_collection_available, c.name AS category_name
                 FROM tests t
                 JOIN test_categories c ON c.id = t.category_id
                 WHERE t.id IN ({$placeholders}) AND t.status = 'active' AND t.deleted_at IS NULL
                   AND c.status = 'active' AND c.deleted_at IS NULL",
                $testIds
            );
            $foundTestIds = [];
            foreach ($rows as $row) {
                $foundTestIds[] = (int) $row['id'];
                $items[] = array_merge(
                    ['type' => 'test', 'id' => (int) $row['id']],
                    PricingService::publicRow($row),
                    [
                        'code' => $row['code'],
                        'name' => $row['name'],
                        'sample_type' => $row['sample_type'],
                        'category_name' => $row['category_name'],
                        'report_turnaround_hours' => (int) $row['report_turnaround_hours'],
                        'home_collection_available' => (int) $row['home_collection_available'],
                        'available' => true,
                    ]
                );
            }
            foreach (array_diff($testIds, $foundTestIds) as $missingId) {
                $missing[] = ['type' => 'test', 'id' => (int) $missingId];
            }
        }

        if ($packageIds !== []) {
            $placeholders = implode(',', array_fill(0, count($packageIds), '?'));
            $rows = Database::fetchAll(
                "SELECT id, name, slug, price, report_turnaround_hours, home_collection_available
                 FROM test_packages
                  WHERE id IN ({$placeholders}) AND status = 'active'
                    AND price IS NOT NULL AND report_turnaround_hours IS NOT NULL AND deleted_at IS NULL",
                $packageIds
            );
            $foundPackageIds = [];
            foreach ($rows as $row) {
                $foundPackageIds[] = (int) $row['id'];
                $items[] = [
                    'type' => 'package',
                    'id' => (int) $row['id'],
                    'code' => null,
                    'name' => $row['name'],
                    'slug' => $row['slug'],
                    'sample_type' => 'Multiple sample types',
                    'report_turnaround_hours' => (int) $row['report_turnaround_hours'],
                    'home_collection_available' => (int) $row['home_collection_available'],
                    'price' => (float) $row['price'],
                    'selling_amount' => (float) $row['price'],
                    'standard_amount' => null,
                    'discount_amount' => null,
                    'discount_percent' => null,
                    'discount_available' => false,
                    'available' => true,
                ];
            }
            foreach (array_diff($packageIds, $foundPackageIds) as $missingId) {
                $missing[] = ['type' => 'package', 'id' => (int) $missingId];
            }
        }

        $subtotal = 0.0;
        foreach ($items as $item) {
            $subtotal += (float) $item['price'];
        }

        return [
            'items' => $items,
            'missing' => $missing,
            'item_count' => count($items),
            'subtotal' => round($subtotal, 2),
        ];
    }

    public static function adminTestDelete(int $id): void
    {
        self::adminTestFind($id);
        $inPackages = Database::fetchOne(
            'SELECT COUNT(*) AS c FROM test_package_items tpi
             JOIN test_packages p ON p.id = tpi.package_id
             WHERE tpi.test_id = ? AND tpi.deleted_at IS NULL AND p.deleted_at IS NULL',
            [$id]
        );
        if ((int) ($inPackages['c'] ?? 0) > 0) {
            throw new HttpException('This test is part of one or more packages. Remove it from those packages first.', 409);
        }
        Database::execute('UPDATE tests SET deleted_at = NOW(), status = "inactive", updated_at = NOW() WHERE id = ?', [$id]);
    }

    // ------------------------------------------------------------------
    // Admin: packages
    // ------------------------------------------------------------------
    public static function adminPackages(): array
    {
        $packages = Database::fetchAll(
            'SELECT * FROM test_packages WHERE deleted_at IS NULL ORDER BY id DESC'
        );
        $packages = self::attachPackageItems($packages);
        foreach ($packages as &$package) {
            $package['items'] = array_map(static fn ($item) => [
                'id' => (int) $item['id'],
                'code' => $item['code'],
                'name' => $item['name'],
                'sample_type' => $item['sample_type'],
                'price' => $item['price'],
                'category_name' => $item['category_name'],
            ], $package['items']);
        }
        return $packages;
    }

    public static function adminPackageFind(int $id): array
    {
        $package = Database::fetchOne('SELECT * FROM test_packages WHERE id = ? AND deleted_at IS NULL', [$id]);
        if ($package === null) {
            throw new HttpException('Test package not found.', 404);
        }
        $packages = self::attachPackageItems([$package]);
        return $packages[0];
    }

    private static function syncPackageItems(int $packageId, array $testIds): void
    {
        $testIds = array_values(array_unique(array_map('intval', $testIds)));
        if ($testIds !== []) {
            $placeholders = implode(',', array_fill(0, count($testIds), '?'));
            $found = Database::fetchAll(
                "SELECT id FROM tests WHERE id IN ({$placeholders}) AND deleted_at IS NULL",
                $testIds
            );
            $validIds = array_map(static fn ($r) => (int) $r['id'], $found);
            if (count($validIds) !== count($testIds)) {
                throw new HttpException('One or more selected tests could not be found.', 422, ['test_ids' => 'One or more selected tests could not be found.']);
            }
        }
        // Removed items are soft-deleted (kept for history/audit); nothing is hard-deleted.
        if ($testIds === []) {
            Database::execute('UPDATE test_package_items SET deleted_at = NOW() WHERE package_id = ? AND deleted_at IS NULL', [$packageId]);
            return;
        }
        $placeholders = implode(',', array_fill(0, count($testIds), '?'));
        Database::execute(
            "UPDATE test_package_items SET deleted_at = NOW() WHERE package_id = ? AND deleted_at IS NULL AND test_id NOT IN ({$placeholders})",
            array_merge([$packageId], $testIds)
        );
        foreach ($testIds as $testId) {
            Database::execute(
                'INSERT INTO test_package_items (package_id, test_id, created_at) VALUES (?, ?, NOW())
                 ON DUPLICATE KEY UPDATE deleted_at = NULL',
                [$packageId, $testId]
            );
        }
    }

    private static function assertPackageTestsActive(int $packageId): void
    {
        $inactive = Database::fetchOne(
            "SELECT COUNT(*) AS c
             FROM test_package_items tpi
             JOIN tests t ON t.id = tpi.test_id
             WHERE tpi.package_id = ? AND tpi.deleted_at IS NULL
               AND (t.status <> 'active' OR t.deleted_at IS NOT NULL)",
            [$packageId]
        );
        if ((int) ($inactive['c'] ?? 0) > 0) {
            throw new HttpException('Active packages can include only active catalogue tests.', 422, ['test_ids' => 'Remove or activate inactive tests before activating this package.']);
        }
    }

    /**
     * Package price = sum of current included-test prices × 0.90 (10% off).
     * This is deliberately recalculated server-side; a client estimate is not trusted.
     */
    public static function calculatePackagePrice(array $testIds): float
    {
        $testIds = array_values(array_unique(array_map('intval', $testIds)));
        if ($testIds === []) {
            throw new HttpException(
                'Select at least one priced active test before setting a package price.',
                422,
                ['test_ids' => 'Select at least one priced active test.']
            );
        }

        $placeholders = implode(',', array_fill(0, count($testIds), '?'));
        $rows = Database::fetchAll(
            "SELECT id, price FROM tests
             WHERE id IN ({$placeholders}) AND status = 'active'
               AND deleted_at IS NULL AND price > 0",
            $testIds
        );
        if (count($rows) !== count($testIds)) {
            throw new HttpException(
                'Every included test must be active and have a positive price.',
                422,
                ['test_ids' => 'Remove inactive or unpriced tests before calculating the package price.']
            );
        }

        $baseAmount = array_sum(array_map(static fn (array $row): float => (float) $row['price'], $rows));
        return round($baseAmount * 0.90, 2);
    }

    public static function adminPackageCreate(array $input): array
    {
        $slug = self::slugify((string) ($input['slug'] ?? $input['name'] ?? ''));
        if ($slug === '') {
            throw new HttpException('Package slug could not be generated.', 422, ['name' => 'Enter a valid package name.']);
        }
        $exists = Database::fetchOne('SELECT id FROM test_packages WHERE slug = ?', [$slug]);
        if ($exists !== null) {
            throw new HttpException('A package with this slug already exists.', 422, ['name' => 'A package with this name already exists.']);
        }
        $testIds = $input['test_ids'] ?? [];
        if (!is_array($testIds)) {
            $testIds = [];
        }
        if (($input['status'] ?? 'active') !== 'draft') {
            $expectedPrice = self::calculatePackagePrice($testIds);
            if (abs((float) ($input['price'] ?? 0) - $expectedPrice) >= 0.01) {
                throw new HttpException(
                    sprintf('Package price must equal 10%% off the included test price total (₹%.2f).', $expectedPrice),
                    422,
                    ['price' => sprintf('Required formula result: ₹%.2f (included test price sum × 0.90, rounded to 2 decimals).', $expectedPrice)]
                );
            }
            $input['price'] = $expectedPrice;
        }

        $id = Database::transaction(function () use ($input, $slug, $testIds): int {
            $packageId = Database::insert(
                'INSERT INTO test_packages (name, slug, description, price, report_turnaround_hours, home_collection_available, is_popular, status, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())',
                [
                    $input['name'],
                    $slug,
                    $input['description'] ?? null,
                    array_key_exists('price', $input) && $input['price'] !== null && $input['price'] !== '' ? (float) $input['price'] : null,
                    array_key_exists('report_turnaround_hours', $input) && $input['report_turnaround_hours'] !== null && $input['report_turnaround_hours'] !== '' ? (int) $input['report_turnaround_hours'] : null,
                    !empty($input['home_collection_available']) ? 1 : 0,
                    !empty($input['is_popular']) ? 1 : 0,
                    $input['status'] ?? 'active',
                ]
            );
            self::syncPackageItems($packageId, $testIds);
            if (($input['status'] ?? 'active') === 'active') {
                self::assertPackageTestsActive($packageId);
            }
            return $packageId;
        });

        return self::adminPackageFind($id);
    }

    public static function adminPackageUpdate(int $id, array $input): array
    {
        $package = self::adminPackageFind($id);
        $testIds = array_key_exists('test_ids', $input) && is_array($input['test_ids'])
            ? $input['test_ids']
            : array_map(static fn (array $item): int => (int) $item['id'], $package['items'] ?? []);
        $resultingStatus = $input['status'] ?? $package['status'];
        if ($resultingStatus !== 'draft') {
            $expectedPrice = self::calculatePackagePrice($testIds);
            if (array_key_exists('price', $input) && $input['price'] !== null && $input['price'] !== ''
                && abs((float) $input['price'] - $expectedPrice) >= 0.01) {
                throw new HttpException(
                    sprintf('Package price must equal 10%% off the included test price total (₹%.2f).', $expectedPrice),
                    422,
                    ['price' => sprintf('Required formula result: ₹%.2f (included test price sum × 0.90, rounded to 2 decimals).', $expectedPrice)]
                );
            }
            // Partial metadata edits may derive the current formula server-side;
            // transitions from draft are still validated as explicit by the controller.
            $input['price'] = $expectedPrice;
        }
        $slug = isset($input['slug']) && $input['slug'] !== '' ? self::slugify((string) $input['slug']) : (string) $package['slug'];
        $exists = Database::fetchOne('SELECT id FROM test_packages WHERE slug = ? AND id <> ?', [$slug, $id]);
        if ($exists !== null) {
            throw new HttpException('A package with this slug already exists.', 422, ['slug' => 'Slug already in use.']);
        }

        Database::transaction(function () use ($id, $input, $package, $slug): void {
            Database::execute(
                'UPDATE test_packages SET name = ?, slug = ?, description = ?, price = ?, report_turnaround_hours = ?,
                    home_collection_available = ?, is_popular = ?, status = ?, updated_at = NOW()
                 WHERE id = ?',
                [
                    $input['name'] ?? $package['name'],
                    $slug,
                    array_key_exists('description', $input) ? $input['description'] : $package['description'],
                    array_key_exists('price', $input) ? (($input['price'] === null || $input['price'] === '') ? null : (float) $input['price']) : $package['price'],
                    array_key_exists('report_turnaround_hours', $input) ? (($input['report_turnaround_hours'] === null || $input['report_turnaround_hours'] === '') ? null : (int) $input['report_turnaround_hours']) : $package['report_turnaround_hours'],
                    array_key_exists('home_collection_available', $input) ? (!empty($input['home_collection_available']) ? 1 : 0) : (int) $package['home_collection_available'],
                    array_key_exists('is_popular', $input) ? (!empty($input['is_popular']) ? 1 : 0) : (int) $package['is_popular'],
                    $input['status'] ?? $package['status'],
                    $id,
                ]
            );
            if (array_key_exists('test_ids', $input) && is_array($input['test_ids'])) {
                self::syncPackageItems($id, $input['test_ids']);
            }
            if (($input['status'] ?? $package['status']) === 'active') {
                self::assertPackageTestsActive($id);
            }
        });

        return self::adminPackageFind($id);
    }

    public static function adminPackageDelete(int $id): void
    {
        Database::fetchOne('SELECT id FROM test_packages WHERE id = ? AND deleted_at IS NULL', [$id])
            ?? throw new HttpException('Test package not found.', 404);
        Database::execute('UPDATE test_packages SET deleted_at = NOW(), status = "inactive", updated_at = NOW() WHERE id = ?', [$id]);
    }

    /**
     * Fixed, idempotent cancer-related package seeder for super-admin use.
     * Only inserts test_packages + test_package_items. No arbitrary SQL/files.
     */
    public static function seedCancerRelatedPackage(bool $apply, string $expectedDbName = ''): array
    {
        $databaseName = (string) config('db.name', '');
        if ($databaseName === '') {
            throw new HttpException('Configured database name is unavailable.', 500);
        }
        if ($apply) {
            if ($expectedDbName === '' || !hash_equals($databaseName, $expectedDbName)) {
                throw new HttpException('Apply requires an exact configured database name match.', 422, ['db_name' => 'Database name does not match the configured database.']);
            }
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
            throw new HttpException('One or more required catalogue tests are missing, inactive, deleted, or unpriced.', 422);
        }
        $selected = array_map(static fn(string $code): array => $byCode[$code], $codes);
        $baseAmount = array_sum(array_map(static fn(array $test): float => (float) $test['price'], $selected));
        $packagePrice = round($baseAmount * 0.90, 2);
        $turnaroundHours = max(array_map(static fn(array $test): int => (int) $test['report_turnaround_hours'], $selected));
        $homeCollection = !in_array(0, array_map(static fn(array $test): int => (int) $test['home_collection_available'], $selected), true);

        $existing = Database::fetchOne(
            'SELECT id, name, slug, description, price, report_turnaround_hours, home_collection_available, status, deleted_at
             FROM test_packages WHERE slug = ?',
            [$packageSlug]
        );
        $result = [
            'mode' => $apply ? 'apply' : 'dry_run',
            'database' => $databaseName,
            'package_name' => $packageName,
            'slug' => $packageSlug,
            'codes' => $codes,
            'base_amount' => round($baseAmount, 2),
            'package_price' => $packagePrice,
            'report_turnaround_hours' => $turnaroundHours,
            'home_collection_available' => (bool) $homeCollection,
            'changed' => false,
            'message' => '',
        ];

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
                throw new HttpException('A package with this slug already exists but differs from the approved definition. No changes made.', 409);
            }
            $result['message'] = 'Already present and exact; no changes required.';
            return $result;
        }

        if (!$apply) {
            $result['message'] = 'Dry run only. No changes were made.';
            return $result;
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
            throw new HttpException('Expected unique package-slug index is missing. No changes made.', 409);
        }

        Database::transaction(static function () use ($packageName, $packageSlug, $packageDescription, $packagePrice, $turnaroundHours, $homeCollection, $codes): void {
            $placeholders = implode(',', array_fill(0, count($codes), '?'));
            $lockedTests = Database::fetchAll(
                "SELECT id, code, price, report_turnaround_hours, home_collection_available
                 FROM tests
                 WHERE code IN ({$placeholders}) AND status = 'active' AND deleted_at IS NULL AND price > 0
                 ORDER BY code FOR UPDATE",
                $codes
            );
            if (count($lockedTests) !== count($codes)) {
                throw new HttpException('Catalogue changed or no longer satisfies the approved package definition. No changes made.', 409);
            }
            $lockedBase = array_sum(array_map(static fn(array $test): float => (float) $test['price'], $lockedTests));
            $lockedPrice = round($lockedBase * 0.90, 2);
            $lockedTurnaround = max(array_map(static fn(array $test): int => (int) $test['report_turnaround_hours'], $lockedTests));
            $lockedHomeCollection = !in_array(0, array_map(static fn(array $test): int => (int) $test['home_collection_available'], $lockedTests), true);
            if (abs($lockedPrice - $packagePrice) >= 0.01
                || $lockedTurnaround !== $turnaroundHours
                || (int) $lockedHomeCollection !== (int) $homeCollection) {
                throw new HttpException('Catalogue values changed after dry-run calculation. Re-run dry-run; no changes made.', 409);
            }

            $existing = Database::fetchOne('SELECT id FROM test_packages WHERE slug = ? FOR UPDATE', [$packageSlug]);
            if ($existing !== null) {
                throw new HttpException('A package with this slug already exists. No changes made.', 409);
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
        });

        $result['changed'] = true;
        $result['message'] = 'Package inserted successfully.';
        return $result;
    }

    /**
     * Fixed, idempotent infection & inflammation marker package seeder.
     */
    public static function seedInfectionInflammationPackage(bool $apply, string $expectedDbName = ''): array
    {
        $databaseName = (string) config('db.name', '');
        if ($databaseName === '') {
            throw new HttpException('Configured database name is unavailable.', 500);
        }
        if ($apply) {
            if ($expectedDbName === '' || !hash_equals($databaseName, $expectedDbName)) {
                throw new HttpException('Apply requires an exact configured database name match.', 422, ['db_name' => 'Database name does not match the configured database.']);
            }
        }

        $packageName = 'Infection & Inflammation Marker Package';
        $packageSlug = 'infection-inflammation-marker-package';
        $packageDescription = 'Includes CRP (C-Reactive Protein), Procalcitonin, and IgE (Immunoglobulin E) from the Avinya Diagnostics catalogue. For clinician-recommended evaluation; results require clinician interpretation.';
        $codes = ['CB092', 'CB172', 'CB139'];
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
            throw new HttpException('One or more required catalogue tests are missing, inactive, deleted, or unpriced.', 422);
        }
        $selected = array_map(static fn(string $code): array => $byCode[$code], $codes);
        $baseAmount = array_sum(array_map(static fn(array $test): float => (float) $test['price'], $selected));
        $packagePrice = round($baseAmount * 0.90, 2);
        $turnaroundHours = max(array_map(static fn(array $test): int => (int) $test['report_turnaround_hours'], $selected));
        $homeCollection = !in_array(0, array_map(static fn(array $test): int => (int) $test['home_collection_available'], $selected), true);

        $existing = Database::fetchOne(
            'SELECT id, name, slug, description, price, report_turnaround_hours, home_collection_available, status, deleted_at
             FROM test_packages WHERE slug = ?',
            [$packageSlug]
        );
        $result = [
            'mode' => $apply ? 'apply' : 'dry_run',
            'database' => $databaseName,
            'package_name' => $packageName,
            'slug' => $packageSlug,
            'codes' => $codes,
            'base_amount' => round($baseAmount, 2),
            'package_price' => $packagePrice,
            'report_turnaround_hours' => $turnaroundHours,
            'home_collection_available' => (bool) $homeCollection,
            'changed' => false,
            'message' => '',
        ];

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
                throw new HttpException('A package with this slug already exists but differs from the approved definition. No changes made.', 409);
            }
            $result['message'] = 'Already present and exact; no changes required.';
            return $result;
        }

        if (!$apply) {
            $result['message'] = 'Dry run only. No changes were made.';
            return $result;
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
            throw new HttpException('Expected unique package-slug index is missing. No changes made.', 409);
        }

        Database::transaction(static function () use ($packageName, $packageSlug, $packageDescription, $packagePrice, $turnaroundHours, $homeCollection, $codes): void {
            $placeholders = implode(',', array_fill(0, count($codes), '?'));
            $lockedTests = Database::fetchAll(
                "SELECT id, code, price, report_turnaround_hours, home_collection_available
                 FROM tests
                 WHERE code IN ({$placeholders}) AND status = 'active' AND deleted_at IS NULL AND price > 0
                 ORDER BY code FOR UPDATE",
                $codes
            );
            if (count($lockedTests) !== count($codes)) {
                throw new HttpException('Catalogue changed or no longer satisfies the approved package definition. No changes made.', 409);
            }
            $lockedBase = array_sum(array_map(static fn(array $test): float => (float) $test['price'], $lockedTests));
            $lockedPrice = round($lockedBase * 0.90, 2);
            $lockedTurnaround = max(array_map(static fn(array $test): int => (int) $test['report_turnaround_hours'], $lockedTests));
            $lockedHomeCollection = !in_array(0, array_map(static fn(array $test): int => (int) $test['home_collection_available'], $lockedTests), true);
            if (abs($lockedPrice - $packagePrice) >= 0.01
                || $lockedTurnaround !== $turnaroundHours
                || (int) $lockedHomeCollection !== (int) $homeCollection) {
                throw new HttpException('Catalogue values changed after dry-run calculation. Re-run dry-run; no changes made.', 409);
            }
            $existing = Database::fetchOne('SELECT id FROM test_packages WHERE slug = ? FOR UPDATE', [$packageSlug]);
            if ($existing !== null) {
                throw new HttpException('A package with this slug already exists. No changes made.', 409);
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
        });

        $result['changed'] = true;
        $result['message'] = 'Package inserted successfully.';
        return $result;
    }

    private static function seederDirectory(): string
    {
        return dirname(__DIR__) . '/scripts/seeders';
    }

    private static function resolveSeederScript(string $seederId): array
    {
        if (!preg_match('/^[a-zA-Z0-9_-]+$/', $seederId)) {
            throw new HttpException('Invalid seeder id.', 422);
        }
        $dir = realpath(self::seederDirectory());
        if ($dir === false) {
            throw new HttpException('Seeder directory not found.', 404);
        }
        $file = $dir . DIRECTORY_SEPARATOR . $seederId . '.seeder.php';
        $real = realpath($file);
        if ($real === false || dirname($real) !== $dir || !is_file($real)) {
            throw new HttpException('Unknown seeder.', 404);
        }
        return ['id' => $seederId, 'path' => $real, 'script' => 'backend/scripts/seeders/' . basename($real)];
    }

    private static function readSeederMeta(string $seederId, string $path): array
    {
        $command = [PHP_BINARY, $path, '--meta'];
        $proc = proc_open($command, [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, dirname(__DIR__, 2));
        if (!is_resource($proc)) {
            return ['id' => $seederId, 'name' => $seederId, 'slug' => '', 'codes' => [], 'formula' => '', 'created_at' => '', 'script' => 'backend/scripts/seeders/' . basename($path)];
        }
        $out = stream_get_contents($pipes[1]);
        fclose($pipes[1]);
        $err = stream_get_contents($pipes[2]);
        fclose($pipes[2]);
        $exit = proc_close($proc);
        $meta = json_decode((string) $out, true);
        if ($exit !== 0 || !is_array($meta)) {
            return ['id' => $seederId, 'name' => $seederId, 'slug' => '', 'codes' => [], 'formula' => '', 'created_at' => '', 'script' => 'backend/scripts/seeders/' . basename($path), 'meta_error' => trim((string) $err) ?: 'Metadata unavailable'];
        }
        $meta['id'] = $seederId;
        $meta['script'] = 'backend/scripts/seeders/' . basename($path);
        return $meta;
    }

    public static function listSeeders(): array
    {
        $dir = self::seederDirectory();
        if (!is_dir($dir)) {
            return [];
        }
        $files = glob($dir . '/*.seeder.php') ?: [];
        usort($files, static fn(string $a, string $b): int => filemtime($b) <=> filemtime($a));
        $items = [];
        foreach ($files as $file) {
            $base = basename($file);
            $id = preg_replace('/\.seeder\.php$/', '', $base);
            if (!is_string($id) || $id === '' || !preg_match('/^[a-zA-Z0-9_-]+$/', $id)) {
                continue;
            }
            $items[] = self::readSeederMeta($id, $file);
        }
        return $items;
    }

    public static function runSeeder(string $seederId, bool $apply, string $expectedDbName = ''): array
    {
        $resolved = self::resolveSeederScript($seederId);
        $args = [PHP_BINARY, $resolved['path']];
        if ($apply) {
            $args[] = '--apply';
            $args[] = '--db-name=' . $expectedDbName;
        }
        $proc = proc_open($args, [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, dirname(__DIR__, 2));
        if (!is_resource($proc)) {
            throw new HttpException('Could not start seeder process.', 500);
        }
        $out = stream_get_contents($pipes[1]);
        fclose($pipes[1]);
        $err = stream_get_contents($pipes[2]);
        fclose($pipes[2]);
        $exit = proc_close($proc);
        $lines = array_values(array_filter(array_map('trim', explode("\n", (string) $out)), static fn(string $l): bool => $l !== ''));
        $last = end($lines);
        $payload = is_string($last) ? json_decode($last, true) : null;
        if (is_array($payload)) {
            $payload['seeder_id'] = $seederId;
            if ($exit !== 0 && empty($payload['message'])) {
                $payload['message'] = trim((string) $err) ?: 'Seeder failed.';
            }
            if ($exit !== 0) {
                throw new HttpException((string) ($payload['message'] ?? 'Seeder failed.'), 422, $payload);
            }
            return $payload;
        }
        $message = trim((string) $err) ?: trim((string) $out) ?: 'Seeder failed.';
        if ($exit !== 0) {
            throw new HttpException($message, 422);
        }
        return ['seeder_id' => $seederId, 'mode' => $apply ? 'apply' : 'dry_run', 'changed' => false, 'message' => $message, 'database' => (string) config('db.name', '')];
    }
}
