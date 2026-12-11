<?php

namespace App\Http\Controllers;

use App\Services\AuditService;
use App\Services\SessionRevocation;
use App\Support\PublicSession;
use App\Support\UiText;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class AuthController extends Controller
{
    public function loginPage()
    {
        return Inertia::render('Login');
    }

    public function login(Request $r)
    {
        $data = $r->validate(['employee_id' => 'required|string|max:80', 'password' => 'required|string']);
        $key = strtolower($data['employee_id']).'|'.$r->ip();
        if (RateLimiter::tooManyAttempts($key, 5)) {
            throw ValidationException::withMessages(['employee_id' => UiText::translate('Terlalu banyak percobaan. Coba lagi dalam ').RateLimiter::availableIn($key).UiText::translate(' detik.')]);
        }
        if (! Auth::attempt([...$data, 'active' => true], false)) {
            RateLimiter::hit($key, 60);
            throw ValidationException::withMessages(['employee_id' => UiText::translate('ID pegawai atau password tidak cocok.')]);
        }
        RateLimiter::clear($key);
        $r->session()->regenerate();
        AuditService::record($r->user(), 'auth.login', $r->user());

        return redirect()->intended('/beranda');
    }

    public function logout(Request $r)
    {
        // Staff and applicant share one browser session. Logging a staff account out must not end an applicant
        // verification open in another tab (Surat Tugas tracking); that has its own "Akhiri sesi" button.
        $applicant = array_filter($r->session()->only(PublicSession::KEYS), fn ($value) => $value !== null);
        Auth::logout();
        $r->session()->invalidate();
        $r->session()->regenerateToken();
        foreach ($applicant as $key => $value) {
            $r->session()->put($key, $value);
        }

        return redirect('/masuk');
    }

    public function profile(Request $r)
    {
        return Inertia::render('Profile');
    }

    public function updateProfile(Request $r)
    {
        $data = $r->validate(['location' => 'nullable|string|max:160']);
        DB::transaction(function () use ($r, $data) {
            $r->user()->update($data);
            AuditService::record($r->user(), 'profile.updated', $r->user(), $data);
        });

        return back()->with('success', UiText::translate('Profil diperbarui.'));
    }

    public function password(Request $r)
    {
        $data = $r->validate(['current_password' => ['required', 'current_password'], 'password' => ['required', 'confirmed', 'min:12', 'max:128']]);
        if (Hash::check($data['password'], $r->user()->password)) {
            throw ValidationException::withMessages(['password' => UiText::translate('Gunakan password baru.')]);
        }
        DB::transaction(function () use ($r, $data) {
            $r->user()->update(['password' => $data['password'], 'must_change_password' => false]);
            AuditService::record($r->user(), 'auth.password_changed', $r->user());
            DB::afterCommit(fn () => SessionRevocation::revoke($r->user(), $r->session()->getId()));
        });
        $r->session()->regenerate();

        return redirect('/beranda')->with('success', UiText::translate('Password diperbarui.'));
    }
}
