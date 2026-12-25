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
                    t.code, t.name, t.description, t.sample_type, t.preparation_instructions,
                    t.report_turnaround_hours, t.price, t.home_collection_available, t.is_popular
             FROM tests t
             JOIN test_categories c ON c.id = t.category_id
             WHERE {$whereSql}
             ORDER BY {$orderBy}
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );

        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    public static function publicTest(int $id): array
    {
        $test = Database::fetchOne(
            "SELECT t.id, t.category_id, c.name AS category_name, c.slug AS category_slug,
                    t.code, t.name, t.description, t.sample_type, t.preparation_instructions,
                    t.report_turnaround_hours, t.price, t.home_collection_available, t.is_popular, t.status
             FROM tests t
             JOIN test_categories c ON c.id = t.category_id
             WHERE t.id = ? AND t.status = 'active' AND t.deleted_at IS NULL",
            [$id]
        );
        if ($test === null) {
            throw new HttpException('Test not found.', 404);
        }
        $test['packages'] = Database::fetchAll(
            "SELECT p.id, p.name, p.slug, p.price
             FROM test_package_items tpi
             JOIN test_packages p ON p.id = tpi.package_id
             WHERE tpi.test_id = ? AND p.status = 'active' AND p.deleted_at IS NULL",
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
            "SELECT tpi.package_id, t.id, t.code, t.name, t.sample_type, t.price, c.name AS category_name
             FROM test_package_items tpi
             JOIN tests t ON t.id = tpi.test_id
             JOIN test_categories c ON c.id = t.category_id
             WHERE tpi.package_id IN ({$placeholders}) AND t.deleted_at IS NULL
             ORDER BY t.name ASC",
            $ids
        );
        $grouped = [];
        foreach ($items as $item) {
            $grouped[(int) $item['package_id']][] = $item;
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
             WHERE status = 'active' AND deleted_at IS NULL
             ORDER BY is_popular DESC, name ASC"
        );
        return self::attachPackageItems($packages);
    }

    public static function publicPackage(int|string $idOrSlug): array
    {
        if (ctype_digit((string) $idOrSlug)) {
            $package = Database::fetchOne(
                "SELECT id, name, slug, description, price, report_turnaround_hours, home_collection_available, is_popular, status
                 FROM test_packages WHERE id = ? AND status = 'active' AND deleted_at IS NULL",
                [(int) $idOrSlug]
            );
        } else {
            $package = Database::fetchOne(
                "SELECT id, name, slug, description, price, report_turnaround_hours, home_collection_available, is_popular, status
                 FROM test_packages WHERE slug = ? AND status = 'active' AND deleted_at IS NULL",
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
             WHERE status = 'active'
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
             ORDER BY t.id DESC
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );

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
        return $row;
    }

    public static function adminTestCreate(array $input): array
    {
        $code = strtoupper(trim((string) $input['code']));
        $exists = Database::fetchOne('SELECT id FROM tests WHERE code = ?', [$code]);
        if ($exists !== null) {
            throw new HttpException('A test with this code already exists.', 422, ['code' => 'Test code must be unique.']);
        }
        self::adminCategoryFind((int) $input['category_id']);

        $id = Database::insert(
            'INSERT INTO tests (category_id, code, name, description, sample_type, preparation_instructions,
                report_turnaround_hours, price, home_collection_available, is_popular, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [
                (int) $input['category_id'],
                $code,
                $input['name'],
                $input['description'] ?? null,
                $input['sample_type'],
                $input['preparation_instructions'] ?? null,
                (int) ($input['report_turnaround_hours'] ?? 24),
                (float) ($input['price'] ?? 0),
                !empty($input['home_collection_available']) ? 1 : 0,
                !empty($input['is_popular']) ? 1 : 0,
                $input['status'] ?? 'active',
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

        Database::execute(
            'UPDATE tests SET category_id = ?, code = ?, name = ?, description = ?, sample_type = ?,
                preparation_instructions = ?, report_turnaround_hours = ?, price = ?,
                home_collection_available = ?, is_popular = ?, status = ?, updated_at = NOW()
             WHERE id = ?',
            [
                (int) ($input['category_id'] ?? $test['category_id']),
                $code,
                $input['name'] ?? $test['name'],
                array_key_exists('description', $input) ? $input['description'] : $test['description'],
                $input['sample_type'] ?? $test['sample_type'],
                array_key_exists('preparation_instructions', $input) ? $input['preparation_instructions'] : $test['preparation_instructions'],
                (int) ($input['report_turnaround_hours'] ?? $test['report_turnaround_hours']),
                (float) ($input['price'] ?? $test['price']),
                array_key_exists('home_collection_available', $input) ? (!empty($input['home_collection_available']) ? 1 : 0) : (int) $test['home_collection_available'],
                array_key_exists('is_popular', $input) ? (!empty($input['is_popular']) ? 1 : 0) : (int) $test['is_popular'],
                $input['status'] ?? $test['status'],
                $id,
            ]
        );
        return self::adminTestFind($id);
    }

    public static function adminTestDelete(int $id): void
    {
        self::adminTestFind($id);
        $inPackages = Database::fetchOne(
            'SELECT COUNT(*) AS c FROM test_package_items tpi
             JOIN test_packages p ON p.id = tpi.package_id
             WHERE tpi.test_id = ? AND p.deleted_at IS NULL',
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
        Database::execute('DELETE FROM test_package_items WHERE package_id = ?', [$packageId]);
        if ($testIds === []) {
            return;
        }
        $placeholders = implode(',', array_fill(0, count($testIds), '?'));
        $found = Database::fetchAll(
            "SELECT id FROM tests WHERE id IN ({$placeholders}) AND deleted_at IS NULL",
            $testIds
        );
        $validIds = array_map(static fn ($r) => (int) $r['id'], $found);
        if (count($validIds) !== count($testIds)) {
            throw new HttpException('One or more selected tests could not be found.', 422, ['test_ids' => 'One or more selected tests could not be found.']);
        }
        foreach ($validIds as $testId) {
            Database::execute(
                'INSERT INTO test_package_items (package_id, test_id, created_at) VALUES (?, ?, NOW())',
                [$packageId, $testId]
            );
        }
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

        $id = Database::transaction(function () use ($input, $slug, $testIds): int {
            $packageId = Database::insert(
                'INSERT INTO test_packages (name, slug, description, price, report_turnaround_hours, home_collection_available, is_popular, status, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())',
                [
                    $input['name'],
                    $slug,
                    $input['description'] ?? null,
                    (float) ($input['price'] ?? 0),
                    (int) ($input['report_turnaround_hours'] ?? 48),
                    !empty($input['home_collection_available']) ? 1 : 0,
                    !empty($input['is_popular']) ? 1 : 0,
                    $input['status'] ?? 'active',
                ]
            );
            self::syncPackageItems($packageId, $testIds);
            return $packageId;
        });

        return self::adminPackageFind($id);
    }

    public static function adminPackageUpdate(int $id, array $input): array
    {
        $package = self::adminPackageFind($id);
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
                    (float) ($input['price'] ?? $package['price']),
                    (int) ($input['report_turnaround_hours'] ?? $package['report_turnaround_hours']),
                    array_key_exists('home_collection_available', $input) ? (!empty($input['home_collection_available']) ? 1 : 0) : (int) $package['home_collection_available'],
                    array_key_exists('is_popular', $input) ? (!empty($input['is_popular']) ? 1 : 0) : (int) $package['is_popular'],
                    $input['status'] ?? $package['status'],
                    $id,
                ]
            );
            if (array_key_exists('test_ids', $input) && is_array($input['test_ids'])) {
                self::syncPackageItems($id, $input['test_ids']);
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
}
