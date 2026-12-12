<?php

use App\Http\Controllers\StEmployeeController;
use App\Http\Controllers\StTaskController;
use App\Http\Middleware\PrivateStResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/public/services/surat-tugas', [StEmployeeController::class, 'entry']);
Route::prefix('public/st')->middleware(['throttle:120,1,st-public', PrivateStResponse::class])->controller(StEmployeeController::class)->group(function () {
    Route::get('new', 'form');
    Route::post('new', 'store')->middleware('throttle:12,1,st-submit')->block();
    Route::get('history', 'history');
    Route::get('history/{id}', 'detail')->whereNumber('id');
});
// The workspace form lives under Layanan (DEC-073); the old address answers 301 for one release and keeps ?previous. The POST keeps /st/new.
Route::middleware(['auth', 'portal', PrivateStResponse::class])->get('/layanan/surat-tugas/baru', [StEmployeeController::class, 'form']);
Route::prefix('st')->middleware(['auth', 'portal', PrivateStResponse::class])->group(function () {
    Route::get('new', fn (Request $request) => redirect('/layanan/surat-tugas/baru'.($request->getQueryString() ? '?'.$request->getQueryString() : ''), 301));
    Route::controller(StEmployeeController::class)->group(function () {
        Route::post('new', 'store')->middleware('throttle:12,1,st-submit');
        Route::get('mine', 'history');
        Route::get('mine/{id}', 'detail')->whereNumber('id');
    });
    Route::controller(StTaskController::class)->prefix('tasks')->group(function () {
        Route::get('/', 'index');
        Route::get('{id}', 'show')->whereNumber('id');
        Route::post('{id}/decision', 'decision');
        Route::post('{id}/checkpoint', 'checkpoint');
        Route::get('{id}/pdf/{mode}', 'pdf')->whereIn('mode', ['download', 'print']);
    });
});
