<?php

declare(strict_types=1);

class TokenService
{
    /**
     * Issue a new opaque bearer token. Only the SHA-256 hash is stored.
     *
     * @return array{token: string, expires_at: string}
     */
    public static function issue(int $userId): array
    {
        $raw = bin2hex(random_bytes(32));
        $hash = hash('sha256', $raw);
        $ttlDays = (int) config('auth.token_ttl_days', 7);
        $expiresAt = date('Y-m-d H:i:s', time() + $ttlDays * 86400);

        Database::insert(
            'INSERT INTO auth_tokens (user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, NOW())',
            [$userId, $hash, $expiresAt]
        );

        // Opportunistic cleanup of expired/revoked tokens for this user
        Database::execute(
            'DELETE FROM auth_tokens WHERE user_id = ? AND (expires_at < NOW() OR revoked_at IS NOT NULL) AND created_at < DATE_SUB(NOW(), INTERVAL 1 DAY)',
            [$userId]
        );

        return ['token' => $raw, 'expires_at' => $expiresAt];
    }

    public static function revoke(string $rawToken): void
    {
        Database::execute(
            'UPDATE auth_tokens SET revoked_at = NOW() WHERE token_hash = ? AND revoked_at IS NULL',
            [hash('sha256', $rawToken)]
        );
    }

    public static function revokeAllForUser(int $userId): void
    {
        Database::execute(
            'UPDATE auth_tokens SET revoked_at = NOW() WHERE user_id = ? AND revoked_at IS NULL',
            [$userId]
        );
    }
}
