<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class PrivateGateResponse
{
    public function handle(Request $r, Closure $next)
    {
        $response = $next($r);
        if ($r->is('gate', 'gate/*', 'vehicle-requests/*/exit-proof')) {
            $response->headers->set('Cache-Control', 'no-store, private');
            $response->headers->set('Referrer-Policy', 'no-referrer');
        }

        return $response;
    }
}
