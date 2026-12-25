<?php

declare(strict_types=1);

class Request
{
    private static ?array $body = null;

    /** API path with the /api prefix and trailing slash removed. */
    public static function path(): string
    {
        $uri = $_SERVER['REQUEST_URI'] ?? '/';
        $path = parse_url($uri, PHP_URL_PATH) ?: '/';
        $path = rawurldecode($path);

        // Strip /api prefix if present (production and Vite dev proxy use /api)
        $path = preg_replace('#^/api(?=/|$)#', '', $path) ?? $path;
        // Support deployment under a sub-directory: strip script directory if needed
        $scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
        if ($scriptDir !== '' && $scriptDir !== '.' && str_starts_with($path, $scriptDir . '/')) {
            $path = substr($path, strlen($scriptDir));
        }

        if ($path === '' || $path === '/') {
            return '/';
        }
        return '/' . trim($path, '/');
    }

    public static function body(): array
    {
        if (self::$body !== null) {
            return self::$body;
        }

        $contentType = $_SERVER['CONTENT_TYPE'] ?? $_SERVER['HTTP_CONTENT_TYPE'] ?? '';
        if (stripos($contentType, 'application/json') !== false) {
            $raw = file_get_contents('php://input');
            if ($raw !== false && trim($raw) !== '') {
                $decoded = json_decode($raw, true);
                if (!is_array($decoded)) {
                    throw new HttpException('Invalid JSON request body.', 400);
                }
                self::$body = $decoded;
                return self::$body;
            }
        }

        self::$body = $_POST ?? [];
        return self::$body;
    }

    public static function query(): array
    {
        return $_GET ?? [];
    }

    public static function input(string $key, $default = null)
    {
        $body = self::body();
        if (array_key_exists($key, $body)) {
            return $body[$key];
        }
        $query = self::query();
        if (array_key_exists($key, $query)) {
            return $query[$key];
        }
        return $default;
    }

    public static function queryParam(string $key, $default = null)
    {
        return $_GET[$key] ?? $default;
    }

    public static function header(string $name): ?string
    {
        $serverKey = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
        if (!empty($_SERVER[$serverKey])) {
            return (string) $_SERVER[$serverKey];
        }
        if (strcasecmp($name, 'Content-Type') === 0 && !empty($_SERVER['CONTENT_TYPE'])) {
            return (string) $_SERVER['CONTENT_TYPE'];
        }
        if (strcasecmp($name, 'Authorization') === 0) {
            if (!empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
                return (string) $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
            }
            if (function_exists('getallheaders')) {
                $headers = getallheaders();
                foreach ($headers as $k => $v) {
                    if (strcasecmp($k, 'Authorization') === 0) {
                        return (string) $v;
                    }
                }
            }
        }
        return null;
    }

    public static function bearerToken(): ?string
    {
        $header = self::header('Authorization');
        if ($header !== null && preg_match('/^Bearer\s+([A-Za-z0-9]+)$/i', trim($header), $m)) {
            return $m[1];
        }
        return null;
    }

    public static function ip(): string
    {
        return (string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0');
    }

    public static function userAgent(): string
    {
        return substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255);
    }

    public static function files(): array
    {
        return $_FILES ?? [];
    }

    public static function resetBody(): void
    {
        self::$body = null;
    }
}
