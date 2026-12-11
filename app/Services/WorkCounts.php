<?php

namespace App\Services;

use App\Models\PortalNotification;
use App\Models\StPerson;
use App\Models\User;
use App\Services\St\Directory;

/**
 * The two numbers on the navigation (spec 01): items where it is the viewer's turn, and unread notifications. The first is one
 * indexed count over work_items_v, the same rows as Perlu tindakan on Beranda; the browser never derives it.
 */
final class WorkCounts
{
    /** @return array{beranda: int, kotakMasuk: int} */
    public static function for(User $user, StPerson|false|null $staff = false): array
    {
        $staff = $staff === false && Directory::enabled() ? Directory::staff($user) : ($staff ?: null);

        return ['beranda' => WorkItems::countMyTurn($user, $staff), 'kotakMasuk' => PortalNotification::visibleTo($user, $staff)->whereNull('read_at')->count()];
    }

    public static function myTurn(User $user): int
    {
        return WorkItems::countMyTurn($user);
    }
}
