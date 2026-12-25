<?php

declare(strict_types=1);

class Cors
{
    public static function isAllowed(?string $origin): bool
    {
        if ($origin === null || $origin === '') {
            return false;
        }
        $allowed = config('cors.origin', []);
        return in_array($origin, (array) $allowed, true);
    }
}
