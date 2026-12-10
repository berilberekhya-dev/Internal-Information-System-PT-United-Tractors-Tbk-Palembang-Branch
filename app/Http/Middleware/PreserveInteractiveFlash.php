<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class PreserveInteractiveFlash
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // Polling and draft requests must not consume messages intended for a page visit.
        if ($request->hasSession() && $request->expectsJson() && ! $request->headers->has('X-Inertia')) {
            $request->session()->keep(['success', 'warning', 'notice', 'errors', '_old_input', 'registered_letter', 'submitted']);
        }

        return $response;
    }
}
