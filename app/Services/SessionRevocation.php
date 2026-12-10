<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class SessionRevocation
{
    public static function revoke(User $user, ?string $except = null): void
    {
        if (config('session.driver') !== 'database') {
            return;
        }
        $q = DB::connection(config('session.connection'))->table(config('session.table'))->where('user_id', $user->id);
        if ($except) {
            $q->where('id', '!=', $except);
        }
        $q->delete();
    }
}
