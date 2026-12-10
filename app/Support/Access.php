<?php

namespace App\Support;

use App\Models\Asset;
use App\Models\CaseRecord;
use App\Models\User;
use App\Models\VehicleRequest;

final class Access
{
    public static function vehicle(User $u, VehicleRequest $r): bool
    {
        return $r->user_id === $u->id || $u->isHead() || $u->hasCapability('manage_vehicles') || $u->hasCapability('view_security')
            || ($r->status === 'held' && $u->teams()->where('code', 'GA')->exists()) || in_array($u->id, [$r->vehicle->approver_id, $r->vehicle->backup_approver_id], true);
    }

    public static function case(User $u, CaseRecord $r): bool
    {
        return $r->reporter_id === $u->id || $u->isHead() || $u->inTeam($r->team_id);
    }

    public static function caseWork(User $u, CaseRecord $r): bool
    {
        return $u->inTeam($r->team_id);
    }

    public static function asset(User $u, Asset $a): bool
    {
        return $a->user_id === $u->id || $a->pic_id === $u->id || $u->isHead() || $u->hasCapability('manage_assets');
    }
}
