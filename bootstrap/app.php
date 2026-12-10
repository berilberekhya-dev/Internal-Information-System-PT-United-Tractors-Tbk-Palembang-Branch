<?php

use App\Http\Middleware\EnsurePortalUser;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\PreserveInteractiveFlash;
use App\Http\Middleware\PrivateGateResponse;
use App\Http\Middleware\RequestContext;
use App\Http\Middleware\SetPortalPreferences;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Session\Middleware\AuthenticateSession;
use Inertia\Inertia;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(web: __DIR__.'/../routes/web.php', commands: __DIR__.'/../routes/console.php', health: '/up')
    ->withMiddleware(function (Middleware $m): void {
        $m->web(append: [AuthenticateSession::class, PreserveInteractiveFlash::class, RequestContext::class, SetPortalPreferences::class, HandleInertiaRequests::class, PrivateGateResponse::class]);
        $m->alias(['portal' => EnsurePortalUser::class]);
    })
    ->withExceptions(function (Exceptions $e): void {
        $e->shouldRenderJsonWhen(fn (Request $r) => $r->expectsJson());
        $e->respond(function ($response, $exception, Request $request) {
            $status = $response->getStatusCode();
            if (! $request->expectsJson() && (in_array($status, [403, 404, 410], true) || (! config('app.debug') && in_array($status, [500, 503], true)))) {
                return Inertia::render('Error', ['status' => $status])->toResponse($request)->setStatusCode($status);
            }

            return $response;
        });
    })->create();
