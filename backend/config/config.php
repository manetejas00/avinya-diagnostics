<?php

declare(strict_types=1);

$appEnv = Env::get('APP_ENV', 'development');
$debug = Env::bool('APP_DEBUG', $appEnv !== 'production');
$storage = Env::get('STORAGE_PATH', '');
if ($storage === null || trim($storage) === '') {
    // Hostinger layout: <account>/public_html/api -> store private files in <account>/storage
    if (basename(dirname(BASE_PATH)) === 'public_html') {
        $storage = dirname(BASE_PATH, 2) . '/storage';
    } else {
        $storage = BASE_PATH . '/storage';
    }
}
$storage = rtrim($storage, '/\\');

$corsOrigins = Env::get('CORS_ALLOWED_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173');
$origins = array_values(array_filter(array_map('trim', explode(',', (string) $corsOrigins))));

return [
    'app' => [
        'env' => $appEnv,
        'debug' => $debug,
        'timezone' => Env::get('APP_TIMEZONE', 'Asia/Kolkata') ?: 'Asia/Kolkata',
    ],
    'db' => [
        'host' => Env::get('DB_HOST', '127.0.0.1'),
        'port' => Env::int('DB_PORT', 3306),
        'name' => Env::get('DB_NAME', 'avinya_diagnostics'),
        'user' => Env::get('DB_USER', 'root'),
        'pass' => Env::get('DB_PASS', '') ?? '',
        'charset' => 'utf8mb4',
    ],
    'cors' => [
        'origin' => $origins,
    ],
    'storage' => [
        'path' => $storage,
        'reports' => $storage . '/reports',
        'templates' => BASE_PATH . '/resources/demo',
    ],
    'logs' => [
        'path' => BASE_PATH . '/logs',
    ],
    'auth' => [
        'token_ttl_days' => max(1, Env::int('TOKEN_TTL_DAYS', 7)),
    ],
    'uploads' => [
        'max_report_bytes' => Env::int('MAX_REPORT_UPLOAD_BYTES', 5 * 1024 * 1024),
        'allowed_mimes' => ['application/pdf'],
        'max_import_bytes' => Env::int('MAX_IMPORT_UPLOAD_BYTES', 5 * 1024 * 1024),
        'max_import_rows' => Env::int('MAX_IMPORT_ROWS', 5000),
    ],
];
