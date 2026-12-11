<?php

namespace App\Services;

use App\Models\AssetClaim;
use App\Models\CaseRecord;
use App\Models\PortalNotification;
use App\Models\StPerson;
use App\Models\StRequest;
use App\Models\StStep;
use App\Models\User;
use App\Models\VehicleRequest;
use App\Services\St\Directory;
use Illuminate\Support\Facades\Schema;

/**
 * The two numbers on the navigation (spec 01): items where it is the viewer's turn, and unread notifications.
 * Each term is one indexed count. "Your turn" here uses the same server rules as Perlu tindakan on Beranda; the
 * browser never derives it. The gz-home read model replaces these terms with one query over work_items_v.
 */
final class WorkCounts
{
    /** @return array{beranda: int, kotakMasuk: int} */
    public static function for(User $user, StPerson|false|null $staff = false): array
    {
        $staff = $staff === false && Directory::enabled() ? Directory::staff($user) : ($staff ?: null);

        return ['beranda' => self::myTurn($user, $staff), 'kotakMasuk' => PortalNotification::visibleTo($user, $staff)->whereNull('read_at')->count()];
    }

    public static function myTurn(User $user, StPerson|false|null $staff = false): int
    {
        $teamIds = $user->teamIds();
        $count = VehicleRequest::where('status', 'pending')
            ->whereHas('vehicle', fn ($q) => $q->inPortal()->where(fn ($q) => $q->where('approver_id', $user->id)->orWhere('backup_approver_id', $user->id)))->count();
        $count += CaseRecord::where('reporter_id', $user->id)->where('status', 'open')->where('stage', 'awaiting_verification')->count();
        $count += CaseRecord::where('pic_id', $user->id)->where('status', 'open')->where('stage', 'in_progress')->whereIn('team_id', $teamIds)->count();
        $count += CaseRecord::where('status', 'open')->where('stage', 'assigned')->whereIn('team_id', $teamIds)->count();
        if ($user->hasCapability('manage_assets')) {
            $count += AssetClaim::where('status', 'pending')->count();
        }
        $staff = $staff === false ? (Directory::enabled() ? Directory::staff($user) : null) : $staff;
        if ($staff) {
            $count += StStep::where('user_id', $user->id)->where('status', 'pending')->count();
            if ($staff->duty === 'CASHIER') {
                $count += StRequest::where('branch', $staff->branch)->whereIn('execution', ['ready', 'awaiting_cashout'])->count();
            }
        }

        return $count;
    }
}
