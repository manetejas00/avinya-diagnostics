<?php

declare(strict_types=1);

class TestCenterService
{
    public const INPUT_RULES = [
        'name' => 'required|string|max:150',
        'code' => 'required|string|max:30',
        'city' => 'max:100',
        'address' => 'max:255',
        'phone' => 'regex:/^[0-9+\-\s]{0,20}$/',
        'email' => 'email|max:190',
        'status' => 'in:active,inactive',
    ];

    public static function publicList(): array
    {
        return Database::fetchAll(
            "SELECT id, name, code, city, address, phone, email
             FROM test_centers
             WHERE deleted_at IS NULL AND status = 'active'
             ORDER BY name ASC"
        );
    }

    public static function adminList(): array
    {
        $rows = Database::fetchAll(
            'SELECT tc.*,
                    (SELECT COUNT(*) FROM appointments a WHERE a.test_center_id = tc.id AND a.deleted_at IS NULL) AS appointment_count,
                    (SELECT COUNT(*) FROM users u WHERE u.test_center_id = tc.id AND u.deleted_at IS NULL) AS user_count
             FROM test_centers tc
             WHERE tc.deleted_at IS NULL
             ORDER BY tc.name ASC'
        );
        foreach ($rows as &$row) {
            $row['appointment_count'] = (int) ($row['appointment_count'] ?? 0);
            $row['user_count'] = (int) ($row['user_count'] ?? 0);
        }
        return $rows;
    }

    public static function find(int $id): array
    {
        $center = Database::fetchOne('SELECT * FROM test_centers WHERE id = ? AND deleted_at IS NULL', [$id]);
        if ($center === null) {
            throw new HttpException('Test center not found.', 404);
        }
        return $center;
    }

    /** Validate that a center exists and is active; returns the center row. */
    public static function assertActive(int $id): array
    {
        $center = Database::fetchOne('SELECT * FROM test_centers WHERE id = ? AND deleted_at IS NULL', [$id]);
        if ($center === null) {
            throw new HttpException('The selected test center was not found.', 422, ['test_center_id' => 'Test center not found.']);
        }
        if ($center['status'] !== 'active') {
            throw new HttpException('The selected test center is currently inactive.', 422, ['test_center_id' => 'Test center is inactive.']);
        }
        return $center;
    }

    public static function findForUser(?int $centerId): ?array
    {
        if ($centerId === null) {
            return null;
        }
        return Database::fetchOne('SELECT * FROM test_centers WHERE id = ? AND deleted_at IS NULL', [$centerId]);
    }

    public static function create(array $input, array $actor): array
    {
        Validator::validateOrFail($input, self::INPUT_RULES);
        $input = self::normalize($input);
        $code = strtoupper((string) $input['code']);
        $existing = Database::fetchOne('SELECT id FROM test_centers WHERE code = ?', [$code]);
        if ($existing !== null) {
            throw new HttpException('A test center with this code already exists.', 422, ['code' => 'Code already in use.']);
        }

        $id = Database::insert(
            'INSERT INTO test_centers (name, code, city, address, phone, email, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [
                trim((string) $input['name']),
                $code,
                $input['city'] ?? null,
                $input['address'] ?? null,
                $input['phone'] ?? null,
                $input['email'] ?? null,
                $input['status'] ?? 'active',
            ]
        );
        Audit::log((int) $actor['id'], 'test_center.created', 'test_centers', $id, ['code' => $code]);
        return self::find($id);
    }

    public static function update(int $id, array $input, array $actor): array
    {
        $center = self::find($id);
        $merged = [
            'name' => array_key_exists('name', $input) ? $input['name'] : $center['name'],
            'code' => array_key_exists('code', $input) ? $input['code'] : $center['code'],
            'city' => array_key_exists('city', $input) ? $input['city'] : $center['city'],
            'address' => array_key_exists('address', $input) ? $input['address'] : $center['address'],
            'phone' => array_key_exists('phone', $input) ? $input['phone'] : $center['phone'],
            'email' => array_key_exists('email', $input) ? $input['email'] : $center['email'],
            'status' => array_key_exists('status', $input) ? $input['status'] : $center['status'],
        ];
        $merged = self::normalize($merged);
        Validator::validateOrFail($merged, self::INPUT_RULES);

        $code = strtoupper((string) $merged['code']);
        $existing = Database::fetchOne('SELECT id FROM test_centers WHERE code = ? AND id <> ?', [$code, $id]);
        if ($existing !== null) {
            throw new HttpException('A test center with this code already exists.', 422, ['code' => 'Code already in use.']);
        }

        Database::execute(
            'UPDATE test_centers SET name = ?, code = ?, city = ?, address = ?, phone = ?, email = ?, status = ?, updated_at = NOW() WHERE id = ?',
            [
                trim((string) $merged['name']),
                $code,
                $merged['city'] ?? null,
                $merged['address'] ?? null,
                $merged['phone'] ?? null,
                $merged['email'] ?? null,
                (string) $merged['status'],
                $id,
            ]
        );
        Audit::log((int) $actor['id'], 'test_center.updated', 'test_centers', $id, ['code' => $code, 'status' => $merged['status']]);
        return self::find($id);
    }

    public static function delete(int $id, array $actor): void
    {
        $center = self::find($id);
        $appointments = (int) (Database::fetchOne(
            'SELECT COUNT(*) AS c FROM appointments WHERE test_center_id = ? AND deleted_at IS NULL',
            [$id]
        )['c'] ?? 0);
        if ($appointments > 0) {
            throw new HttpException('This test center has appointments and cannot be deleted. Mark it inactive instead.', 409);
        }
        $users = (int) (Database::fetchOne(
            'SELECT COUNT(*) AS c FROM users WHERE test_center_id = ? AND deleted_at IS NULL',
            [$id]
        )['c'] ?? 0);
        if ($users > 0) {
            throw new HttpException('This test center still has assigned staff accounts. Reassign or remove them first.', 409);
        }
        Database::execute(
            "UPDATE test_centers SET deleted_at = NOW(), status = 'inactive', updated_at = NOW() WHERE id = ?",
            [$id]
        );
        Audit::log((int) $actor['id'], 'test_center.deleted', 'test_centers', $id, ['code' => $center['code']]);
    }

    private static function normalize(array $input): array
    {
        foreach (['city', 'address', 'phone', 'email'] as $key) {
            if (array_key_exists($key, $input)) {
                $value = $input[$key] === null ? '' : trim((string) $input[$key]);
                $input[$key] = $value === '' ? null : $value;
            }
        }
        if (isset($input['email']) && $input['email'] !== null) {
            $input['email'] = strtolower($input['email']);
        }
        if (isset($input['code'])) {
            $input['code'] = strtoupper(trim((string) $input['code']));
        }
        if (isset($input['name'])) {
            $input['name'] = trim((string) $input['name']);
        }
        return $input;
    }
}
