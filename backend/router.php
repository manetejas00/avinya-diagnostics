<?php
// Router for PHP's built-in development server:
//   php -S 127.0.0.1:8000 -t backend backend/router.php
// Serves static files if they exist; otherwise dispatches to index.php.

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$decoded = rawurldecode($path);

// Mirror backend/.htaccess protections so the development server never serves
// source, private storage, logs, SQL dumps or dotfiles directly. (Production
// Apache enforces the same rules in backend/.htaccess.)
$blocked = preg_match('#/\.#', $decoded) === 1
    || preg_match('#(^|/)\.\.(/|$)#', $decoded) === 1
    || preg_match('#^/(storage|scripts|logs|config|database|resources|controllers|helpers|services|routes|middleware|models|repositories|validators)(/|$)#i', $decoded) === 1
    || preg_match('#\.(sql|log|md|json|lock|ini|env|bak|sh|yml|yaml|htaccess)$#i', $decoded) === 1;

if ($blocked) {
    http_response_code(404);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header_remove('X-Powered-By');
    echo json_encode(['success' => false, 'message' => 'Endpoint not found.']);
    return true;
}

$file = __DIR__ . $decoded;
if ($decoded !== '/' && is_file($file)) {
    return false;
}

require __DIR__ . '/index.php';
