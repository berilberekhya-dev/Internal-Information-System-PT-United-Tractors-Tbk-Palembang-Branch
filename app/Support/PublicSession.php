<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Applicant (pemohon) session helpers shared by the public services and Surat Tugas flows.
 */
class PublicSession
{
    /** Session keys that belong to the applicant, not to the signed-in staff account. */
    public const KEYS = ['public_grant', 'st_grant', 'public_challenge', 'public_return'];

    public static function simulationEnabled(): bool
    {
        return app()->environment('local', 'testing') && (bool) config('public_services.simulation');
    }

    /** Simulation applies only to fictitious @example.test mailboxes on local/testing with simulation on. */
    public static function simulates(?string $email): bool
    {
        return self::simulationEnabled() && is_string($email) && str_ends_with(mb_strtolower(trim($email)), '@example.test');
    }

    /** True when the session still holds an unexpired applicant grant. */
    public static function active(Request $r): bool
    {
        foreach (['public_grant', 'st_grant'] as $key) {
            if (($r->session()->get($key.'.expires') ?? 0) > now()->timestamp) {
                return true;
            }
        }

        return false;
    }

    /** One-time explanatory modal shown on the next page. */
    public static function notice(Request $r, string $title, string $body): void
    {
        $r->session()->flash('notice', ['id' => Str::random(10), 'title' => $title, 'body' => $body]);
    }
}
