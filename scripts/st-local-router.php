<?php

use Illuminate\Http\Request;

$root = dirname(__DIR__);
$database = getenv('DB_DATABASE');
$public = match ($database) {
    'ut_portal_st_local' => $root.'/.runtime/st-local/manual/public',
    'ut_portal_st_browser' => $root.'/.runtime/st-local/browser/public',
    default => null,
};
if (! $public || getenv('APP_ENV') !== 'local' || getenv('DB_HOST') !== '127.0.0.1'
    || getenv('DB_PORT') !== '55441' || ($_SERVER['REMOTE_ADDR'] ?? '') !== '127.0.0.1') {
    http_response_code(403);

    return;
}

chdir($root);
$uri = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');
$file = realpath($public.$uri);
if ($file && is_file($file) && str_starts_with($file, realpath($public).DIRECTORY_SEPARATOR)) {
    return false;
}

header('X-Portal-ST-Preview: '.$database);
define('LARAVEL_START', microtime(true));
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->usePublicPath($public);
$app->handleRequest(Request::capture());
