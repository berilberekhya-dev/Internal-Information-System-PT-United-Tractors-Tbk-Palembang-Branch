<?php

namespace App\Http\Middleware;

use App\Models\PortalNotification;
use App\Models\Vehicle;
use App\Services\St\Directory;
use App\Services\WorkCounts;
use App\Support\PortalNav;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function share(Request $request): array
    {
        $u = $request->is('gate', 'gate/*', 'public/*') ? null : $request->user();
        $staff = $u && Directory::enabled() ? Directory::staff($u) : null;
        $stDuty = $staff?->duty;
        $canApprove = $u && Vehicle::inPortal()->where('active', true)->where(fn ($q) => $q->where('approver_id', $u->id)->orWhere('backup_approver_id', $u->id))->exists();

        return [...parent::share($request), 'auth' => ['user' => $u ? [...$u->toArray(), 'capabilities' => $u->effectiveCapabilities(), 'st_duty' => $stDuty, 'can_manage_feedback' => $u->canManageFeedback(), 'can_approve_vehicles' => $canApprove, 'role_name' => $u->role_name, 'is_head' => $u->isHead(), 'team_ids' => $u->teams()->pluck('teams.id'), 'team_codes' => $u->teams()->pluck('teams.code')] : null],
            'flash' => ['success' => fn () => $request->session()->get('success'), 'warning' => fn () => $request->session()->get('warning'), 'notice' => fn () => $request->session()->get('notice'), 'submitted' => fn () => (bool) $request->session()->get('submitted')],
            'preferences' => $request->attributes->get('portal_preferences'), 'demo' => config('portal.demo'),
            // The workspace frame draws exactly these (spec 01): the server chooses the destinations and counts the work.
            'nav' => fn () => $u ? PortalNav::for($u, $request->path(), $canApprove, $stDuty) : null,
            'counts' => fn () => $u ? WorkCounts::for($u, $staff) : null];
    }
}
