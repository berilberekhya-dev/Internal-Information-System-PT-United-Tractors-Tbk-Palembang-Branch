<?php

namespace App\Services\St;

use App\Models\StPerson;
use App\Services\AuditService;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class Identity
{
    public static function verify(Request $request, array $challenge): void
    {
        $person = StPerson::where('email', $challenge['email'])->where('active', true)->first();
        $profile = $challenge['st_scope'] === 'submit';
        $ok = $person && (! $profile || ($person->nrp === $challenge['employee_id'] &&
            mb_strtolower(Str::squish($person->name)) === mb_strtolower(Str::squish($challenge['name'] ?? ''))));
        $request->session()->forget(['st_grant', 'public_challenge']);
        if (! $ok) {
            if ($person) {
                AuditService::record(null, 'st.verification.denied', $person);
            }
            throw ValidationException::withMessages(['email' => 'Identitas belum dapat diverifikasi. Periksa isian atau hubungi pengelola data pegawai cabang.']);
        }
        AuditService::record(null, 'st.verification.verified', $person);
        $request->session()->put('st_grant', ['person_id' => $person->id, 'email' => $person->email, 'profile' => $profile,
            'expires' => now()->addHours(2)->timestamp, 'simulation' => $challenge['simulation']]);
    }

    public static function person(Request $request, bool $profile = false): ?StPerson
    {
        if (! $request->is('public/*')) {
            $u = $request->user();

            return $u ? StPerson::where('user_id', $u->id)->where('nrp', strtoupper($u->employee_id))->where('active', true)->first() : null;
        }
        $grant = $request->session()->get('st_grant');
        if (! $grant || $grant['expires'] <= now()->timestamp || ($profile && ! $grant['profile']) ||
            (! $request->secure() && ! ($grant['simulation'] && app()->environment('local', 'testing') && config('public_services.simulation')))) {
            return null;
        }

        return StPerson::where('active', true)->where('email', $grant['email'])->find($grant['person_id']);
    }
}
