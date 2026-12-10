<?php

namespace App\Http\Middleware;

use App\Models\GuestApplicant;
use App\Support\PublicSession;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class GuestSession
{
    public function handle(Request $request, Closure $next): Response
    {
        $grant = $request->session()->get('public_grant');
        if (! $grant || $grant['expires'] <= now()->timestamp || (! $request->secure() && ! $grant['simulation'])) {
            $request->session()->forget('public_grant');

            if ($request->expectsJson() || ! $request->isMethod('GET')) {
                abort(403, 'Sesi pemohon berakhir. Verifikasi email kembali.');
            }

            $request->session()->put('public_return', $request->getRequestUri());
            if ($grant) {
                PublicSession::notice($request, 'Sesi pemohon berakhir', 'Verifikasi email berlaku 2 jam. Masukkan email Anda lagi untuk melanjutkan; pengajuan yang sudah dikirim tetap tersimpan.');
            }

            return redirect('/public/identity');
        }

        Inertia::encryptHistory();
        $response = $next($request);
        $response->headers->set('Cache-Control', 'private, no-store');
        $response->headers->set('Referrer-Policy', 'no-referrer');

        return $response;
    }

    public static function key(Request $r): string
    {
        return $r->session()->get('public_grant.email_key');
    }

    public static function owner(Request $r, ?int $id): GuestApplicant
    {
        abort_if($id === null, 404);

        return GuestApplicant::where('email_key', self::key($r))->findOrFail($id);
    }

    public static function applicant(Request $r): ?GuestApplicant
    {
        $id = $r->session()->get('public_grant.applicant_id');

        return $id ? self::owner($r, $id) : null;
    }
}
