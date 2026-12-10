<?php

use App\Http\Controllers\StEmployeeController;
use App\Http\Controllers\StTaskController;
use App\Http\Middleware\PrivateStResponse;
use Illuminate\Support\Facades\Route;

Route::get('/public/services/surat-tugas', [StEmployeeController::class, 'entry']);
Route::prefix('public/st')->middleware(['throttle:120,1,st-public', PrivateStResponse::class])->controller(StEmployeeController::class)->group(function () {
    Route::get('new', 'form');
    Route::post('new', 'store')->middleware('throttle:12,1,st-submit')->block();
    Route::get('history', 'history');
    Route::get('history/{id}', 'detail')->whereNumber('id');
});
Route::prefix('st')->middleware(['auth', 'portal', PrivateStResponse::class])->group(function () {
    Route::controller(StEmployeeController::class)->group(function () {
        Route::get('new', 'form');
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
