<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class SetPortalPreferences
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();
        $theme = $user?->theme ?? $request->cookie('portal_theme', 'system');
        $locale = $user?->locale ?? $request->cookie('portal_locale', 'id');
        $font_size = $user && ! $request->is('gate', 'gate/*')
            ? ($user->font_size ?? 'medium')
            : $request->cookie('portal_font_size', 'medium');
        $theme = in_array($theme, ['light', 'dark', 'system'], true) ? $theme : 'system';
        $locale = in_array($locale, ['id', 'en'], true) ? $locale : 'id';
        $font_size = in_array($font_size, ['small', 'medium', 'large'], true) ? $font_size : 'medium';
        app()->setLocale($locale);
        $request->attributes->set('portal_preferences', compact('theme', 'locale', 'font_size'));

        $response = $next($request);
        if ($user && ! $request->is('gate', 'gate/*') && $request->cookie('portal_font_size') !== $font_size && ! $request->is('preferences')) {
            $response->headers->setCookie(cookie('portal_font_size', $font_size, 525600, '/', null, $request->isSecure(), true, false, 'lax'));
        }

        return $response;
    }
}
