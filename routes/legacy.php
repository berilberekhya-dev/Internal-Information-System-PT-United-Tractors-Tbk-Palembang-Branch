<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

// Renamed workspace pages (ground-zero plan section 4, DEC-070). Every old GET path answers 301 for one release and keeps
// its query string. The POST, PATCH and PUT endpoints keep their old paths as aliases, because a 301 turns a POST into a GET
// and an open form must not lose its submission. Delete this file one release after the new paths ship.
$movedPages = [
    '/login' => '/masuk',
    '/home' => '/beranda',
    '/services' => '/layanan',
    '/notification-center' => '/kotak-masuk',
    '/settings' => '/pengaturan',
    '/adm/dashboard' => '/dasbor',
    '/letters' => '/surat',
    '/letters/create' => '/surat/baru',
    '/assets' => '/aset',
    '/stocktakes' => '/aset/stock-opname',
    '/admin/users' => '/kelola/akun',
    '/admin/vehicles' => '/kelola/kendaraan',
    '/admin/gate' => '/kelola/pos',
    '/admin/data-readiness' => '/kelola/kesiapan-data',
    '/admin/email-deliveries' => '/kelola/email',
];

/** Paths with one id; the id is carried over. */
$movedRecords = [
    '/letters/{id}' => '/surat/{id}',
    '/stocktakes/{id}' => '/aset/stock-opname/{id}',
];

$withQuery = fn (Request $request, string $path) => $path.($request->getQueryString() ? '?'.$request->getQueryString() : '');

foreach ($movedPages as $old => $new) {
    Route::get($old, fn (Request $request) => redirect($withQuery($request, $new), 301));
}
foreach ($movedRecords as $old => $new) {
    Route::get($old, fn (Request $request, string $id) => redirect($withQuery($request, str_replace('{id}', $id, $new)), 301))->whereNumber('id');
}
