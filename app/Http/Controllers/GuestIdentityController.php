<?php

namespace App\Http\Controllers;

use App\Models\GuestApplicant;
use App\Models\StPerson;
use App\Services\GuestNotices;
use App\Services\St\Identity;
use App\Support\PublicSession;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class GuestIdentityController extends Controller
{
    public function page(Request $r)
    {
        Inertia::encryptHistory();
        $destination = explode('?', $r->session()->get('public_return', '/public/requests'), 2)[0];
        $challenge = $r->session()->get('public_challenge');
        $pending = $challenge && $challenge['expires'] > now()->timestamp ? $challenge : null;
        $simulation = PublicSession::simulationEnabled();

        return Inertia::render('Public/Identity', [
            'stService' => str_starts_with($destination, '/public/st/'),
            'requireProfile' => $destination === '/public/st/new' || str_starts_with($destination, '/public/services/') || str_starts_with($destination, '/public/vehicles/') && ! str_contains($destination, '/requests/'),
            'pendingEmail' => $pending['email'] ?? null,
            'simulationCode' => $simulation ? ($pending['simulation_code'] ?? null) : null,
            'simulation' => (bool) $simulation,
            'mailReady' => $r->secure() && GuestNotices::available(),
        ])->toResponse($r)->setPrivate()->header('Cache-Control', 'private, no-store');
    }

    public function send(Request $r)
    {
        $destination = explode('?', $r->session()->get('public_return', ''), 2)[0];
        $stScope = str_starts_with($destination, '/public/st/') ? ($destination === '/public/st/new' ? 'submit' : 'track') : null;
        $profile = $stScope ? $stScope === 'submit' : $r->boolean('profile');
        $data = $r->validate([
            'email' => 'required|email:rfc|max:254', 'name' => ($profile ? 'required' : 'nullable').'|string|min:2|max:160',
            'employee_id' => ($profile ? 'required' : 'nullable').'|string|regex:/\A[A-Za-z0-9][A-Za-z0-9.\/-]{1,39}\z/',
        ], ['employee_id.regex' => 'Isi NRP dengan huruf, angka, titik, garis miring, atau tanda hubung.']);
        $email = mb_strtolower(trim($data['email']));
        $key = hash_hmac('sha256', $email, (string) config('app.key'));
        $simulationEnabled = PublicSession::simulationEnabled();
        $simulation = PublicSession::simulates($email);
        if (! $simulation && (! $r->secure() || ! GuestNotices::available())) {
            throw ValidationException::withMessages(['email' => $simulationEnabled
                ? 'Pengiriman ke Gmail atau email kantor belum aktif. Pakai alamat @example.test untuk mendapat kode simulasi di layar.'
                : 'Pengiriman kode belum tersedia di alamat portal ini.']);
        }
        // Fictitious @example.test simulation mailboxes (local/testing only) skip the mailbox limits so demos can repeat.
        if (! $simulation && ! RateLimiter::attempt('public-email:'.$key, 3, fn () => true, 600)) {
            throw ValidationException::withMessages(['email' => 'Terlalu banyak permintaan. Coba lagi dalam 10 menit.']);
        }
        if (! $simulation && $stScope && ! RateLimiter::attempt('st-code-cooldown:'.$key, 1, fn () => true, 60)) {
            throw ValidationException::withMessages(['email' => 'Tunggu satu menit sebelum meminta kode baru.']);
        }
        $code = (string) random_int(100000, 999999);
        $nonce = bin2hex(random_bytes(24));
        $r->session()->forget('public_challenge');
        if (! $simulation) {
            try {
                GuestNotices::mail($email, 'Kode verifikasi', "Kode verifikasi Anda: {$code}\n\nKode berlaku 10 menit. Abaikan jika Anda tidak memintanya.");
            } catch (\Throwable) {
                throw ValidationException::withMessages(['email' => 'Kode belum dapat dikirim. Coba lagi beberapa saat.']);
            }
        }
        $r->session()->put('public_challenge', [
            'email' => $email, 'email_key' => $key, 'name' => $profile ? $data['name'] : null,
            'employee_id' => $profile ? strtoupper($data['employee_id']) : null,
            'st_scope' => $stScope, 'nonce' => $nonce, 'code_hash' => $this->digest($nonce, $code), 'expires' => now()->addMinutes(10)->timestamp,
            'attempts' => 0, 'simulation' => $simulation, 'simulation_code' => $simulation ? $code : null,
        ]);

        return redirect('/public/identity');
    }

    public function verify(Request $r)
    {
        $code = $r->validate(['code' => 'required|digits:6'])['code'];
        $challenge = $r->session()->get('public_challenge');
        if (! $challenge || $challenge['expires'] <= now()->timestamp || $challenge['attempts'] >= 5) {
            $r->session()->forget('public_challenge');
            throw ValidationException::withMessages(['code' => 'Kode berakhir. Minta kode baru.']);
        }
        $r->session()->increment('public_challenge.attempts');
        if (! hash_equals($challenge['code_hash'], $this->digest($challenge['nonce'], $code))) {
            // Five tries per code (DEC-077): say how many are left so a wrong digit does not feel like a trap.
            $left = max(0, 5 - $r->session()->get('public_challenge.attempts'));

            throw ValidationException::withMessages(['code' => $left > 0 ? 'Kode tidak cocok. Sisa '.$left.' kali percobaan.' : 'Kode tidak cocok. Tidak ada percobaan tersisa, minta kode baru.']);
        }
        abort_unless($r->secure() || $challenge['simulation'], 403);
        $lookup = ['email_key' => $challenge['email_key']];
        // One verified mailbox opens both trackers ("Cek pengajuan saya" and Surat Tugas history), so switching
        // between them never asks for a second code. Submitting a Surat Tugas still needs its own profile check.
        if ($challenge['st_scope'] ?? null) {
            Identity::verify($r, $challenge);
            $this->grantPublic($r, $lookup, GuestApplicant::where($lookup)->latest('id')->first(), $challenge['simulation']);
            Inertia::clearHistory();
            $r->session()->regenerate(true);
            $destination = $r->session()->pull('public_return', '/public/st/history');

            return redirect(str_starts_with($destination, '/public/st/') ? $destination : '/public/st/history');
        }
        $applicant = $challenge['name'] === null
            ? GuestApplicant::where($lookup)->latest('id')->first()
            : GuestApplicant::firstOrCreate([...$lookup, 'name' => $challenge['name'], 'employee_id' => $challenge['employee_id']], ['email' => $challenge['email']]);
        $r->session()->forget(['public_challenge', 'st_grant']);
        $person = StPerson::where('email', $challenge['email'])->where('active', true)->first();
        if ($person) {
            $r->session()->put('st_grant', ['person_id' => $person->id, 'email' => $person->email, 'profile' => false,
                'expires' => now()->addHours(2)->timestamp, 'simulation' => $challenge['simulation']]);
        }
        Inertia::clearHistory();
        $r->session()->regenerate(true);
        $this->grantPublic($r, $lookup, $applicant, $challenge['simulation']);
        $destination = $r->session()->pull('public_return', '/public/requests');

        return redirect(str_starts_with($destination, '/public/') ? $destination : '/public/requests');
    }

    public function end(Request $r)
    {
        Inertia::clearHistory();
        $r->session()->forget(['public_grant', 'public_challenge', 'public_return', 'st_grant']);
        $r->session()->regenerate(true);

        return redirect('/');
    }

    private function grantPublic(Request $r, array $lookup, ?GuestApplicant $applicant, bool $simulation): void
    {
        $r->session()->put('public_grant', [...$lookup, 'applicant_id' => $applicant?->id, 'expires' => now()->addHours(2)->timestamp, 'simulation' => $simulation]);
    }

    private function digest(string $nonce, string $code): string
    {
        return hash_hmac('sha256', $nonce.':'.$code, (string) config('app.key'));
    }
}
