<?php

namespace App\Http\Middleware;

use App\Support\UiText;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class EnsurePortalUser
{
    public function handle(Request $r, Closure $next)
    {
        if (! $r->user()->active) {
            Auth::logout();
            $r->session()->invalidate();
            $r->session()->regenerateToken();

            return redirect('/masuk')->withErrors(['employee_id' => UiText::translate('Akun tidak aktif.')]);
        }
        if ($r->user()->must_change_password && ! $r->is('profile', 'profile/password', 'logout', 'notifications*')) {
            return redirect('/profile')->with('warning', UiText::translate('Ganti password awal sebelum melanjutkan.'));
        }

        return $next($r);
    }
}
