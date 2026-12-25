<?php

declare(strict_types=1);

class UserService
{
    public static function rolesWithPermissions(): array
    {
        $roles = Database::fetchAll('SELECT id, name, label, description FROM roles ORDER BY id ASC');
        $perms = Database::fetchAll(
            'SELECT rp.role_id, p.code, p.label
             FROM role_permissions rp
             JOIN permissions p ON p.id = rp.permission_id
             ORDER BY p.code ASC'
        );
        $grouped = [];
        foreach ($perms as $perm) {
            $grouped[(int) $perm['role_id']][] = ['code' => $perm['code'], 'label' => $perm['label']];
        }
        foreach ($roles as &$role) {
            $role['permissions'] = $grouped[(int) $role['id']] ?? [];
        }
        return $roles;
    }

    public static function list(array $filters, int $page, int $perPage, int $offset): array
    {
        $where = ['u.deleted_at IS NULL', "r.name <> 'patient'"];
        $params = [];

        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $where[] = '(u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)';
            $like = '%' . $search . '%';
            array_push($params, $like, $like, $like);
        }
        if (!empty($filters['role_id'])) {
            $where[] = 'u.role_id = ?';
            $params[] = (int) $filters['role_id'];
        } elseif (!empty($filters['role'])) {
            $where[] = 'r.name = ?';
            $params[] = (string) $filters['role'];
        }
        if (!empty($filters['status']) && in_array($filters['status'], ['active', 'inactive'], true)) {
            $where[] = 'u.status = ?';
            $params[] = (string) $filters['status'];
        }

        $whereSql = implode(' AND ', $where);
        $total = (int) (Database::fetchOne(
            "SELECT COUNT(*) AS c FROM users u JOIN roles r ON r.id = u.role_id WHERE {$whereSql}",
            $params
        )['c'] ?? 0);

        $rows = Database::fetchAll(
            "SELECT u.id, u.name, u.email, u.phone, u.role_id, u.test_center_id, tc.name AS test_center_name,
                    r.name AS role_name, r.label AS role_label,
                    u.status, u.is_demo, u.last_login_at, u.created_at, u.updated_at,
                    cs.id AS collection_staff_id, cs.status AS collection_staff_status, cs.mobile AS collection_staff_mobile
             FROM users u
             JOIN roles r ON r.id = u.role_id
             LEFT JOIN test_centers tc ON tc.id = u.test_center_id AND tc.deleted_at IS NULL
             LEFT JOIN collection_staff cs ON cs.user_id = u.id AND cs.deleted_at IS NULL
             WHERE {$whereSql}
             ORDER BY u.id DESC
             LIMIT {$perPage} OFFSET {$offset}",
            $params
        );

        return ['items' => $rows, 'pagination' => Pagination::meta($total, $page, $perPage)];
    }

    public static function find(int $id): array
    {
        $user = Database::fetchOne(
            'SELECT u.id, u.name, u.email, u.phone, u.role_id, u.test_center_id, tc.name AS test_center_name,
                    r.name AS role_name, r.label AS role_label,
                    u.status, u.is_demo, u.last_login_at, u.created_at, u.updated_at,
                    cs.id AS collection_staff_id, cs.status AS collection_staff_status, cs.mobile AS collection_staff_mobile
             FROM users u
             JOIN roles r ON r.id = u.role_id
             LEFT JOIN test_centers tc ON tc.id = u.test_center_id AND tc.deleted_at IS NULL
             LEFT JOIN collection_staff cs ON cs.user_id = u.id AND cs.deleted_at IS NULL
             WHERE u.id = ? AND u.deleted_at IS NULL',
            [$id]
        );
        if ($user === null) {
            throw new HttpException('User not found.', 404);
        }
        if ($user['role_name'] === 'patient') {
            throw new HttpException('Patient accounts are managed from the Patients module.', 422);
        }
        return $user;
    }

    private static function findRole(int $roleId): array
    {
        $role = Database::fetchOne('SELECT * FROM roles WHERE id = ?', [$roleId]);
        if ($role === null) {
            throw new HttpException('Please select a valid role.', 422, ['role_id' => 'Role not found.']);
        }
        if ($role['name'] === 'patient') {
            throw new HttpException('Patient accounts are managed through patient registration and records, not the staff user screen.', 422, ['role_id' => 'Invalid role for staff user.']);
        }
        return $role;
    }

    private static function assertCanManageRole(array $actor, string $roleName): void
    {
        if (in_array($roleName, ['super_admin', 'lab_admin'], true) && $actor['role_name'] !== 'super_admin') {
            throw new HttpException('Only a Super Admin can manage administrator accounts.', 403);
        }
    }

    private static function assertNotLastSuperAdmin(int $userId, string $currentRoleName, string $newRoleName, string $newStatus): void
    {
        if ($currentRoleName !== 'super_admin') {
            return;
        }
        if ($newRoleName === 'super_admin' && $newStatus === 'active') {
            return;
        }
        $count = (int) (Database::fetchOne(
            "SELECT COUNT(*) AS c FROM users u JOIN roles r ON r.id = u.role_id
             WHERE r.name = 'super_admin' AND u.deleted_at IS NULL AND u.status = 'active' AND u.id <> ?",
            [$userId]
        )['c'] ?? 0);
        if ($count < 1) {
            throw new HttpException('At least one active Super Admin account must remain.', 409);
        }
    }

    public static function create(array $input, array $actor): array
    {
        Validator::validateOrFail($input, [
            'name' => 'required|string|max:150',
            'email' => 'required|email|max:190',
            'phone' => 'required|string|max:20',
            'password' => 'required|string|min:8|max:100|confirmed',
            'role_id' => 'required|integer',
            'status' => 'in:active,inactive',
        ]);

        $role = self::findRole((int) $input['role_id']);
        self::assertCanManageRole($actor, (string) $role['name']);

        $testCenterId = null;
        if ($role['name'] === 'test_center') {
            if (empty($input['test_center_id']) || !ctype_digit((string) $input['test_center_id'])) {
                throw new HttpException('Select a test center for this Test Center account.', 422, ['test_center_id' => 'Test center is required.']);
            }
            $center = TestCenterService::find((int) $input['test_center_id']);
            $testCenterId = (int) $center['id'];
        }

        $email = strtolower(trim((string) $input['email']));
        $existing = Database::fetchOne('SELECT id FROM users WHERE email = ?', [$email]);
        if ($existing !== null) {
            throw new HttpException('This email address is already registered.', 422, ['email' => 'Email address already in use.']);
        }

        $status = $input['status'] ?? 'active';
        $userId = Database::transaction(function () use ($input, $role, $testCenterId, $email, $status): int {
            $id = Database::insert(
                'INSERT INTO users (role_id, test_center_id, name, email, phone, password_hash, status, is_demo, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, 0, NOW(), NOW())',
                [
                    (int) $role['id'],
                    $testCenterId,
                    trim((string) $input['name']),
                    $email,
                    trim((string) $input['phone']),
                    password_hash((string) $input['password'], PASSWORD_BCRYPT),
                    $status,
                ]
            );
            if ($role['name'] === 'collection_staff') {
                Database::execute(
                    'INSERT INTO collection_staff (user_id, name, mobile, email, status, created_at, updated_at)
                     VALUES (?, ?, ?, ?, ?, NOW(), NOW())',
                    [$id, trim((string) $input['name']), trim((string) $input['phone']), $email, $status]
                );
            }
            return $id;
        });

        Audit::log((int) $actor['id'], 'user.created', 'users', $userId, [
            'role' => $role['name'],
            'email' => $email,
            'test_center_id' => $testCenterId,
        ]);

        return self::find($userId);
    }

    public static function update(int $id, array $input, array $actor): array
    {
        $user = self::find($id);
        self::assertCanManageRole($actor, (string) $user['role_name']);

        $role = isset($input['role_id']) ? self::findRole((int) $input['role_id']) : null;
        $newRoleName = $role['name'] ?? (string) $user['role_name'];
        self::assertCanManageRole($actor, $newRoleName);

        $testCenterId = $user['test_center_id'] !== null ? (int) $user['test_center_id'] : null;
        if (array_key_exists('test_center_id', $input)) {
            $rawCenter = $input['test_center_id'];
            $testCenterId = ($rawCenter === '' || $rawCenter === null) ? null : (int) $rawCenter;
        }
        if ($newRoleName === 'test_center') {
            if ($testCenterId === null || $testCenterId < 1) {
                throw new HttpException('Select a test center for this Test Center account.', 422, ['test_center_id' => 'Test center is required.']);
            }
            $center = TestCenterService::find($testCenterId);
            $testCenterId = (int) $center['id'];
        } else {
            $testCenterId = null;
        }

        $selfEdit = (int) $actor['id'] === $id;
        if ($selfEdit && ($role !== null && (int) $role['id'] !== (int) $user['role_id'])) {
            throw new HttpException('You cannot change your own role.', 409, ['role_id' => 'You cannot change your own role.']);
        }
        if ($selfEdit && isset($input['status']) && $input['status'] !== 'active') {
            throw new HttpException('You cannot deactivate your own account.', 409, ['status' => 'You cannot deactivate your own account.']);
        }

        Validator::validateOrFail(array_merge([
            'name' => $user['name'],
            'email' => $user['email'],
            'phone' => $user['phone'] ?? '',
            'status' => $user['status'],
        ], $input), [
            'name' => 'required|string|max:150',
            'email' => 'required|email|max:190',
            'phone' => 'max:20',
            'status' => 'in:active,inactive',
        ]);

        $email = strtolower(trim((string) ($input['email'] ?? $user['email'])));
        $existing = Database::fetchOne('SELECT id FROM users WHERE email = ? AND id <> ?', [$email, $id]);
        if ($existing !== null) {
            throw new HttpException('This email address is already registered.', 422, ['email' => 'Email address already in use.']);
        }

        $newStatus = $input['status'] ?? $user['status'];
        self::assertNotLastSuperAdmin($id, (string) $user['role_name'], $newRoleName, $newStatus);

        $name = trim((string) ($input['name'] ?? $user['name']));
        $phone = trim((string) ($input['phone'] ?? ($user['phone'] ?? '')));

        Database::transaction(function () use ($id, $user, $role, $newRoleName, $newStatus, $name, $email, $phone, $testCenterId): void {
            Database::execute(
                'UPDATE users SET role_id = ?, test_center_id = ?, name = ?, email = ?, phone = ?, status = ?, updated_at = NOW() WHERE id = ?',
                [
                    (int) ($role['id'] ?? $user['role_id']),
                    $testCenterId,
                    $name,
                    $email,
                    $phone !== '' ? $phone : null,
                    $newStatus,
                    $id,
                ]
            );

            $profile = Database::fetchOne('SELECT * FROM collection_staff WHERE user_id = ? AND deleted_at IS NULL', [$id]);
            if ($newRoleName === 'collection_staff') {
                if ($profile === null) {
                    Database::execute(
                        'INSERT INTO collection_staff (user_id, name, mobile, email, status, created_at, updated_at)
                         VALUES (?, ?, ?, ?, ?, NOW(), NOW())',
                        [$id, $name, $phone !== '' ? $phone : 'Not provided', $email, $newStatus]
                    );
                } else {
                    Database::execute(
                        'UPDATE collection_staff SET name = ?, mobile = ?, email = ?, status = ?, updated_at = NOW() WHERE id = ?',
                        [$name, $phone !== '' ? $phone : $profile['mobile'], $email, $newStatus, (int) $profile['id']]
                    );
                }
            } elseif ($profile !== null) {
                Database::execute(
                    'UPDATE collection_staff SET deleted_at = NOW(), status = "inactive", updated_at = NOW() WHERE id = ?',
                    [(int) $profile['id']]
                );
            }

            if ($newStatus !== 'active') {
                Database::execute(
                    'UPDATE auth_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
                    [$id]
                );
            }
        });

        Audit::log((int) $actor['id'], 'user.updated', 'users', $id, [
            'role' => $newRoleName,
            'status' => $newStatus,
            'email' => $email,
            'test_center_id' => $testCenterId,
        ]);

        return self::find($id);
    }

    public static function resetPassword(int $id, array $input, array $actor): void
    {
        $user = self::find($id);
        self::assertCanManageRole($actor, (string) $user['role_name']);

        Validator::validateOrFail($input, [
            'password' => 'required|string|min:8|max:100|confirmed',
        ]);

        Database::transaction(function () use ($id, $input): void {
            Database::execute(
                'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?',
                [password_hash((string) $input['password'], PASSWORD_BCRYPT), $id]
            );
            TokenService::revokeAllForUser($id);
        });

        Audit::log((int) $actor['id'], 'user.password_reset', 'users', $id);
    }

    public static function delete(int $id, array $actor): void
    {
        $user = self::find($id);
        self::assertCanManageRole($actor, (string) $user['role_name']);
        if ((int) $actor['id'] === $id) {
            throw new HttpException('You cannot delete your own account.', 409);
        }
        self::assertNotLastSuperAdmin($id, (string) $user['role_name'], '', 'inactive');

        Database::transaction(function () use ($id, $user): void {
            Database::execute(
                'UPDATE users SET deleted_at = NOW(), status = "inactive", updated_at = NOW() WHERE id = ?',
                [$id]
            );
            Database::execute(
                'UPDATE collection_staff SET deleted_at = NOW(), status = "inactive", updated_at = NOW() WHERE user_id = ? AND deleted_at IS NULL',
                [$id]
            );
            TokenService::revokeAllForUser($id);
        });

        Audit::log((int) $actor['id'], 'user.deleted', 'users', $id, ['email' => $user['email'], 'role' => $user['role_name']]);
    }

    public static function collectionStaffList(): array
    {
        return Database::fetchAll(
            "SELECT cs.id, cs.user_id, cs.name, cs.mobile, cs.email, cs.status,
                    (SELECT COUNT(*) FROM appointments a WHERE a.collection_agent_id = cs.id AND a.deleted_at IS NULL
                       AND a.appointment_date >= CURDATE() AND a.status NOT IN ('cancelled','report_delivered')) AS upcoming_count
             FROM collection_staff cs
             WHERE cs.deleted_at IS NULL AND cs.status = 'active'
             ORDER BY cs.name ASC"
        );
    }
}
