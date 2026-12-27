<?php

declare(strict_types=1);

require __DIR__ . '/config/bootstrap.php';

// Do not advertise the PHP runtime version in responses (defence in depth).
header_remove('X-Powered-By');

// CORS preflight
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (Cors::isAllowed($origin)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Authorization, Content-Type, Accept, X-Requested-With');
    header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

try {
    /** @var Router $router */
    $router = require __DIR__ . '/routes/api.php';
    $router->dispatch($_SERVER['REQUEST_METHOD'] ?? 'GET', Request::path());
} catch (HttpException $e) {
    Response::error($e->getMessage(), $e->getStatusCode(), $e->getErrors());
} catch (PDOException $e) {
    Logger::error('Database error', [
        'message' => $e->getMessage(),
        'code' => $e->getCode(),
    ]);
    Response::error('A database error occurred. Please try again.', 500);
} catch (Throwable $e) {
    Logger::error('Unhandled exception', [
        'message' => $e->getMessage(),
        'file' => $e->getFile(),
        'line' => $e->getLine(),
    ]);
    Response::error(config('app.debug') ? $e->getMessage() : 'Something went wrong on the server.', 500);
}
