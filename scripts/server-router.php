<?php

$root = dirname(__DIR__);
chdir($root);
$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');
$path = realpath($root.'/public'.$uri);
if ($uri !== '/' && $path && is_file($path) && str_starts_with($path, $root.DIRECTORY_SEPARATOR.'public'.DIRECTORY_SEPARATOR)) {
    return false;
}

$entry = '/public/services/surat-tugas';
$method = $_SERVER['REQUEST_METHOD'] ?? '';
if ($uri === $entry && in_array($method, ['GET', 'HEAD'], true)
    && ($_SERVER['SERVER_PORT'] ?? '') === '8000' && ($_SERVER['REMOTE_ADDR'] ?? '') === '127.0.0.1'
    && in_array(strtolower($_SERVER['HTTP_HOST'] ?? ''), ['127.0.0.1:8000', 'localhost:8000'], true)
    && getenv('APP_ENV') === 'local' && getenv('DB_DATABASE') === 'ut_portal_prepilot_adm') {
    $build = $root.'/public/build';
    $manifest = is_file($build.'/manifest.json') ? json_decode(file_get_contents($build.'/manifest.json'), true) : [];
    $pageAsset = $manifest['resources/js/pages/Public/StEntry.tsx']['file'] ?? null;
    if (! $pageAsset || ! is_file($build.'/'.$pageAsset)) {
        $preview = 'http://127.0.0.1:8096';
        $context = stream_context_create(['http' => ['method' => 'HEAD', 'timeout' => 1.0, 'follow_location' => 0]]);
        $health = @get_headers($preview.'/health', true, $context);
        $ready = str_contains($health[0] ?? '', ' 200 ') && ($health['X-Portal-ST-Preview'] ?? null) === 'ut_portal_st_local';

        header('Cache-Control: no-store');
        header('Vary: X-Inertia');
        if (($_SERVER['HTTP_X_INERTIA'] ?? '') === 'true') {
            // A full navigation keeps the other port's session and asset entry point together.
            header('X-Inertia-Location: '.($ready ? $preview : 'http://127.0.0.1:8000').$entry, true, 409);
        } elseif ($ready) {
            header('Location: '.$preview.$entry, true, 302);
        } else {
            http_response_code(503);
            header('Content-Type: text/plain; charset=UTF-8');
            if ($method === 'GET') {
                echo 'Preview Surat Tugas di port 8096 belum aktif. Buka kembali halaman ini setelah preview dinyalakan.';
            }
        }

        return;
    }
}

require $root.'/public/index.php';
