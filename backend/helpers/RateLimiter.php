<?php

declare(strict_types=1);

class RateLimiter
{
    /**
     * Attempt an action under a rate limit key.
     *
     * @return array{allowed: bool, retry_after: int}
     */
    public static function attempt(string $key, int $maxAttempts, int $windowSeconds, int $blockSeconds): array
    {
        $now = time();
        $row = Database::fetchOne('SELECT * FROM rate_limits WHERE rate_key = ?', [$key]);

        if ($row === null) {
            Database::execute(
                'INSERT INTO rate_limits (rate_key, attempts, window_started_at, blocked_until, updated_at)
                 VALUES (?, 1, ?, NULL, ?)',
                [$key, date('Y-m-d H:i:s', $now), date('Y-m-d H:i:s', $now)]
            );
            return ['allowed' => $maxAttempts >= 1, 'retry_after' => 0];
        }

        if ($row['blocked_until'] !== null) {
            $blockedUntil = strtotime($row['blocked_until']);
            if ($blockedUntil !== false && $blockedUntil > $now) {
                return ['allowed' => false, 'retry_after' => $blockedUntil - $now];
            }
        }

        $windowStart = strtotime($row['window_started_at']) ?: 0;
        if ($now - $windowStart > $windowSeconds) {
            Database::execute(
                'UPDATE rate_limits SET attempts = 1, window_started_at = ?, blocked_until = NULL, updated_at = ? WHERE rate_key = ?',
                [date('Y-m-d H:i:s', $now), date('Y-m-d H:i:s', $now), $key]
            );
            return ['allowed' => true, 'retry_after' => 0];
        }

        $attempts = (int) $row['attempts'] + 1;
        if ($attempts > $maxAttempts) {
            $blockedUntil = $now + $blockSeconds;
            Database::execute(
                'UPDATE rate_limits SET attempts = ?, blocked_until = ?, updated_at = ? WHERE rate_key = ?',
                [$attempts, date('Y-m-d H:i:s', $blockedUntil), date('Y-m-d H:i:s', $now), $key]
            );
            return ['allowed' => false, 'retry_after' => $blockSeconds];
        }

        Database::execute(
            'UPDATE rate_limits SET attempts = ?, updated_at = ? WHERE rate_key = ?',
            [$attempts, date('Y-m-d H:i:s', $now), $key]
        );
        return ['allowed' => true, 'retry_after' => 0];
    }

    public static function clear(string $key): void
    {
        Database::execute('DELETE FROM rate_limits WHERE rate_key = ?', [$key]);
    }

    public static function guard(string $key, int $maxAttempts, int $windowSeconds, int $blockSeconds): void
    {
        $result = self::attempt($key, $maxAttempts, $windowSeconds, $blockSeconds);
        if (!$result['allowed']) {
            $minutes = max(1, (int) ceil($result['retry_after'] / 60));
            header('Retry-After: ' . $result['retry_after']);
            throw new HttpException("Too many attempts. Please try again in {$minutes} minute(s).", 429);
        }
    }
}
