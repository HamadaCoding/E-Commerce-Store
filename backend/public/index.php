<?php


require_once __DIR__ . '/../vendor/autoload.php';

use App\Controllers\AuthController;
use App\Controllers\CartController;
use App\Controllers\CategoryController;
use App\Controllers\ProductController;
use App\Core\Response;

set_exception_handler(static function (Throwable $e): void {
    Response::json([
        'message' => 'Internal server error',
        'error' => $e->getMessage(),
    ], 500);
});

$config = require __DIR__ . '/../config/config.php';

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'None',
        'secure' => true,
    ]);
    session_start();
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowedOrigin = $config['cors_origin'];
if ($allowedOrigin === '*' && $origin !== '') {
    $allowedOrigin = $origin;
}
header('Access-Control-Allow-Origin: ' . $allowedOrigin);
header('Vary: Origin');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD'];
$pos = strrpos($uri, '/api');
if ($pos === false) {
    Response::json(['message' => 'API route not found'], 404);
}
$route = substr($uri, $pos + strlen('/api'));

if ($method === 'GET' && $route === '/products/suggest') {
    (new ProductController())->suggest();
}
if ($method === 'GET' && $route === '/products') {
    (new ProductController())->index();
}
if ($method === 'GET' && preg_match('#^/products/(\d+)$#', $route, $m)) {
    (new ProductController())->show((int) $m[1]);
}
if ($method === 'GET' && $route === '/categories') {
    (new CategoryController())->index();
}
if ($method === 'POST' && $route === '/auth/register') {
    (new AuthController())->register();
}
if ($method === 'POST' && $route === '/auth/login') {
    (new AuthController())->login();
}
if ($method === 'GET' && $route === '/auth/me') {
    (new AuthController())->me();
}
if ($method === 'POST' && $route === '/auth/logout') {
    (new AuthController())->logout();
}
if ($method === 'GET' && $route === '/cart') {
    (new CartController())->index();
}
if ($method === 'POST' && $route === '/cart') {
    (new CartController())->upsert();
}

Response::json(['message' => 'Route not found'], 404);

