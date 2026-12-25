<?php

declare(strict_types=1);

class Auth
{
    private static ?array $user = null;
    private static bool $resolved = false;

    public static function resolve(): ?array
    {
        if (self::$resolved) {
            return self::$user;
        }
        self::$resolved = true;

        $token = Request::bearerToken();
        if ($token === null || !preg_match('/^[a-f0-9]{64}$/', $token)) {
            return null;
        }

        $row = Database::fetchOne(
            'SELECT t.id AS token_id, t.expires_at,
                    u.id, u.name, u.email, u.phone, u.role_id, u.test_center_id, u.status, u.is_demo,
                    r.name AS role_name, tc.name AS test_center_name
             FROM auth_tokens t
             JOIN users u ON u.id = t.user_id
             JOIN roles r ON r.id = u.role_id
             LEFT JOIN test_centers tc ON tc.id = u.test_center_id AND tc.deleted_at IS NULL
             WHERE t.token_hash = ?
               AND t.revoked_at IS NULL
               AND t.expires_at > NOW()
               AND u.deleted_at IS NULL
               AND u.status = "active"
             LIMIT 1',
            [hash('sha256', $token)]
        );

        if ($row === null) {
            return null;
        }

        $tokenId = (int) $row['token_id'];
        unset($row['token_id']);

        $permissions = Database::fetchAll(
            'SELECT p.code
             FROM role_permissions rp
             JOIN permissions p ON p.id = rp.permission_id
             WHERE rp.role_id = ?',
            [(int) $row['role_id']]
        );
        $row['permissions'] = array_values(array_column($permissions, 'code'));

        Database::execute('UPDATE auth_tokens SET last_used_at = NOW() WHERE id = ?', [$tokenId]);

        self::$user = $row;
        return self::$user;
    }

    public static function user(): ?array
    {
        return self::resolve();
    }

    public static function requireUser(): array
    {
        $user = self::resolve();
        if ($user === null) {
            throw new HttpException('Authentication required. Please sign in.', 401);
        }
        return $user;
    }

    public static function requireRole(array $roles, ?array $user = null): array
    {
        $user = $user ?? self::requireUser();
        if (!in_array($user['role_name'], $roles, true)) {
            throw new HttpException('You do not have permission to access this resource.', 403);
        }
        return $user;
    }

    public static function requirePermission(string $permission, ?array $user = null): array
    {
        $user = $user ?? self::requireUser();
        if (!in_array($permission, $user['permissions'], true)) {
            throw new HttpException('You do not have permission to perform this action.', 403);
        }
        return $user;
    }

    public static function requireAnyPermission(array $permissions, ?array $user = null): array
    {
        $user = $user ?? self::requireUser();
        foreach ($permissions as $permission) {
            if (in_array($permission, $user['permissions'], true)) {
                return $user;
            }
        }
        throw new HttpException('You do not have permission to perform this action.', 403);
    }

    public static function hasPermission(string $permission): bool
    {
        $user = self::resolve();
        return $user !== null && in_array($permission, $user['permissions'], true);
    }

    public static function reset(): void
    {
        self::$user = null;
        self::$resolved = false;
    }
}
