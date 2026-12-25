<?php

declare(strict_types=1);

if (!defined('BASE_PATH')) {
    define('BASE_PATH', dirname(__DIR__));
}

require_once __DIR__ . '/Env.php';

// Load .env: explicit path > two levels above backend (Hostinger: /home/user/.env,
// outside public_html) > one level above backend (repo root in dev) > backend/.env
$envFile = Env::get('APP_ENV_FILE');
if ($envFile !== null && $envFile !== '') {
    Env::load($envFile);
}
Env::load(dirname(BASE_PATH, 2) . '/.env');
Env::load(dirname(BASE_PATH) . '/.env');
Env::load(BASE_PATH . '/.env');

$GLOBALS['app_config'] = require __DIR__ . '/config.php';

if (!function_exists('config')) {
    function config(?string $key = null, $default = null)
    {
        $cfg = $GLOBALS['app_config'];
        if ($key === null) {
            return $cfg;
        }
        foreach (explode('.', $key) as $segment) {
            if (!is_array($cfg) || !array_key_exists($segment, $cfg)) {
                return $default;
            }
            $cfg = $cfg[$segment];
        }
        return $cfg;
    }
}

date_default_timezone_set(config('app.timezone', 'Asia/Kolkata'));

// Display errors only in debug; log errors always.
$debug = (bool) config('app.debug', false);
ini_set('display_errors', $debug ? '1' : '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);

$logDir = config('logs.path');
if (!is_dir($logDir)) {
    @mkdir($logDir, 0775, true);
}
ini_set('error_log', $logDir . '/php-error.log');

// Simple class autoloader for backend class folders (no Composer required).
spl_autoload_register(function (string $class): void {
    $dirs = [
        'controllers',
        'services',
        'repositories',
        'helpers',
        'middleware',
        'validators',
        'models',
        'database',
        'routes',
        'config',
    ];
    foreach ($dirs as $dir) {
        $file = BASE_PATH . '/' . $dir . '/' . $class . '.php';
        if (is_file($file)) {
            require_once $file;
            return;
        }
    }
});
