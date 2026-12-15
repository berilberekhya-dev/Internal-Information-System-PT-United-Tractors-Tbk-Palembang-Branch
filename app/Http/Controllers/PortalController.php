<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\AssetClaim;
use App\Models\Attachment;
use App\Models\AuditEvent;
use App\Models\CaseRecord;
use App\Models\EmployeeAchievement;
use App\Models\FeedbackComment;
use App\Models\FeedbackReport;
use App\Models\Information;
use App\Models\Letter;
use App\Models\PortalDraft;
use App\Models\PortalNotification;
use App\Models\Stocktake;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Services\AuditService;
use App\Services\DraftService;
use App\Services\EventService;
use App\Services\St\Directory;
use App\Services\WorkCounts;
use App\Support\Access;
use App\Support\ListQuery;
use App\Support\Organization;
use App\Support\UiText;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class PortalController extends Controller
{
    public function home(Request $r)
    {
        $u = $r->user();
        $pending = VehicleRequest::whereHas('vehicle', fn ($q) => $q->inPortal())->where('status', 'pending')->whereHas('vehicle', fn ($q) => $q->where('approver_id', $u->id)->orWhere('backup_approver_id', $u->id))->count();
        $teamIds = $u->teams()->pluck('teams.id');
        $who = fn ($m) => $m->user?->name ?? $m->reporter?->name ?? $m->guestApplicant?->name;
        $item = fn (string $key, string $type, string $title, ?string $who, string $href, $since) => compact('key', 'type', 'title', 'who', 'href') + ['since' => $since?->toIso8601String()];
        // Perlu tindakan: actual items, oldest first; each source is bounded so Beranda stays cheap.
        $actions = collect()
            ->merge(VehicleRequest::with(['vehicle', 'user', 'guestApplicant'])->where('status', 'pending')->whereHas('vehicle', fn ($q) => $q->inPortal()->where(fn ($q) => $q->where('approver_id', $u->id)->orWhere('backup_approver_id', $u->id)))->oldest()->limit(5)->get()
                ->map(fn ($v) => $item('vr'.$v->id, 'Persetujuan kendaraan', $v->vehicle->plate.' · '.$v->vehicle->name, $who($v), '/vehicle-requests/'.$v->id, $v->created_at)))
            ->merge(CaseRecord::where('reporter_id', $u->id)->where('status', 'open')->where('stage', 'awaiting_verification')->oldest('updated_at')->limit(5)->get()
                ->map(fn ($c) => $item('cv'.$c->id, 'Periksa hasil pekerjaan', $c->title, null, '/cases/'.$c->id, $c->updated_at)))
            ->merge(CaseRecord::with(['reporter', 'guestApplicant'])->where('pic_id', $u->id)->where('status', 'open')->where('stage', 'in_progress')->whereIn('team_id', $teamIds)->oldest()->limit(5)->get()
                ->map(fn ($c) => $item('ct'.$c->id, 'Tugas saya', $c->title, $who($c), '/cases/'.$c->id, $c->created_at)))
            ->merge(CaseRecord::with(['reporter', 'guestApplicant'])->where('status', 'open')->where('stage', 'assigned')->whereIn('team_id', $teamIds)->oldest()->limit(5)->get()
                ->map(fn ($c) => $item('ca'.$c->id, $c->kind === 'it' ? 'Tiket IT menunggu PIC' : 'Temuan menunggu PIC', $c->title, $who($c), '/cases/'.$c->id, $c->created_at)))
            ->merge($u->hasCapability('manage_assets') ? AssetClaim::with(['asset', 'user'])->where('status', 'pending')->oldest()->limit(5)->get()
                ->map(fn ($a) => $item('ac'.$a->id, 'Verifikasi alokasi aset', trim(($a->asset?->brand ?? '').' '.($a->asset?->material ?? '')) ?: ($a->asset_number ?? 'Aset'), $a->user?->name, '/aset?scope=manage&claim_status=pending', $a->created_at)) : [])
            ->sortBy('since')->values()->take(8);
        // Pengajuan saya: what I submitted that is still moving, with its step and who it waits on.
        $mine = collect()
            ->merge(VehicleRequest::with(['vehicle.approver'])->where('user_id', $u->id)->whereIn('status', ['pending', 'stale'])->whereHas('vehicle', fn ($q) => $q->inPortal())->oldest()->limit(5)->get()
                ->map(fn ($v) => $item('vr'.$v->id, 'Pengajuan kendaraan', $v->vehicle->plate.' · '.$v->vehicle->name, $v->status === 'stale' ? $u->name : $v->vehicle->approver?->name, '/vehicle-requests/'.$v->id, $v->created_at) + ['step' => $v->status]))
            ->merge(CaseRecord::with(['team', 'pic'])->where('reporter_id', $u->id)->where('status', 'open')->oldest()->limit(5)->get()
                ->map(fn ($c) => $item('c'.$c->id, $c->kind === 'it' ? 'Tiket IT' : 'Temuan', $c->title, match ($c->stage) {
                    'awaiting_verification' => $u->name, 'in_progress' => $c->pic?->name, default => $c->team?->name
                }, '/cases/'.$c->id, $c->created_at) + ['step' => $c->stage]))
            ->sortBy('since')->values()->take(6);

        return Inertia::render('Home', ['actions' => $actions, 'mine' => $mine, 'departments' => array_map(fn ($d) => ['name' => $d, 'allowed' => $u->canEnterDepartment($d)], Organization::DEPARTMENTS),
            'canApprove' => Vehicle::inPortal()->where('active', true)->where(fn ($q) => $q->where('approver_id', $u->id)->orWhere('backup_approver_id', $u->id))->exists(),
            'drafts' => PortalDraft::where('user_id', $u->id)->where('state', 'active')->where('expires_at', '>', now())->latest()->get()->map(fn ($d) => app(DraftService::class)->present($d)),
            'stats' => ['verification' => CaseRecord::where('reporter_id', $u->id)->where('status', 'open')->where('stage', 'awaiting_verification')->count(), 'it_tasks' => CaseRecord::where('kind', 'it')->where('status', 'open')->whereIn('team_id', $teamIds)->count(),
                'team_findings' => CaseRecord::where('kind', 'finding')->where('status', 'open')->whereIn('team_id', $teamIds)->count(),
                'asset_claims' => $u->hasCapability('manage_assets') ? AssetClaim::where('status', 'pending')->count() : 0,
                'requests_pending' => VehicleRequest::whereHas('vehicle', fn ($q) => $q->inPortal())->where('user_id', $u->id)->where('status', 'pending')->count(), 'requests_stale' => VehicleRequest::whereHas('vehicle', fn ($q) => $q->inPortal())->where('user_id', $u->id)->where('status', 'stale')->count(),
                'requests' => VehicleRequest::whereHas('vehicle', fn ($q) => $q->inPortal())->where('user_id', $u->id)->whereIn('status', ['pending', 'stale'])->count(), 'cases' => CaseRecord::where('reporter_id', $u->id)->where('status', 'open')->count(),
                'tasks' => CaseRecord::where('pic_id', $u->id)->where('status', 'open')->where('stage', 'in_progress')->whereIn('team_id', $teamIds)->count(), 'approvals' => $pending],
            'showcase' => EmployeeAchievement::forDisplay()->where('published', true)->orderByDesc('published_at')->orderByDesc('id')->limit(3)->get(),
            'information' => Information::where('published', true)->orderByDesc('starts_at')->limit(6)->get()]);
    }

    /** Interim Pekerjaan until the read model of gz-home: the first queue that applies to this person. */
    public function work(Request $r)
    {
        $u = $r->user();
        $target = match (true) {
            Schema::hasTable('st_people') && Directory::staff($u) !== null => '/st/tasks',
            $u->teams()->exists() => '/cases?kind=all&scope=team&assigned=me&status=open&actionable=1',
            $u->isHead() => '/cases?kind=all&scope=all',
            default => '/cases?kind=all&scope=mine',
        };

        return redirect($target);
    }

    public function department(Request $r, string $department)
    {
        abort_unless(in_array($department, Organization::DEPARTMENTS, true) && $r->user()->canEnterDepartment($department), 403);
        if ($department === 'ADM' && $r->user()->isHead()) {
            return redirect('/dasbor');
        }

        return Inertia::render('Department', ['department' => $department]);
    }

    public function dashboard(Request $r)
    {
        abort_unless($r->user()->isHead(), 403);

        $letters = $r->user()->role_code === 'ADH'
            ? ['letters' => Letter::select(['id', 'number', 'applicant_name', 'subject', 'on', 'voided_at'])->orderByDesc('created_at')->orderByDesc('id')->limit(5)->get()]
            : [];

        // DEC-068: "needs a decision" leads the dashboard; branch-wide, oldest first, with who it waits on.
        $decisions = collect()
            ->merge(VehicleRequest::with(['vehicle.approver', 'user', 'guestApplicant'])->whereHas('vehicle', fn ($q) => $q->inPortal())->where('status', 'pending')->oldest()->limit(6)->get()
                ->map(fn ($v) => ['key' => 'vr'.$v->id, 'type' => 'Persetujuan kendaraan', 'title' => $v->vehicle->plate.' · '.($v->user?->name ?? $v->guestApplicant?->name ?? '—'), 'who' => $v->vehicle->approver?->name, 'href' => '/vehicle-requests/'.$v->id.'#next', 'since' => $v->created_at?->toIso8601String()]))
            ->merge(CaseRecord::with('reporter')->where('status', 'open')->where('stage', 'awaiting_verification')->oldest('updated_at')->limit(6)->get()
                ->map(fn ($c) => ['key' => 'cv'.$c->id, 'type' => 'Hasil menunggu verifikasi', 'title' => $c->title, 'who' => $c->reporter?->name, 'href' => '/cases/'.$c->id.'#next', 'since' => $c->updated_at?->toIso8601String()]))
            ->sortBy('since')->values()->take(6);
        $week = now()->subDays(7);

        return Inertia::render('Dashboard', [...$letters, 'decisions' => $decisions, 'metrics' => [
            'finding_new_7d' => CaseRecord::where('kind', 'finding')->where('created_at', '>=', $week)->count(), 'finding_new_prev_7d' => CaseRecord::where('kind', 'finding')->whereBetween('created_at', [now()->subDays(14), $week])->count(),
            'vehicles' => Vehicle::inPortal()->where('active', true)->count(), 'normal' => Vehicle::inPortal()->where('active', true)->where('condition', 'normal')->count(),
            'problem' => Vehicle::inPortal()->where('active', true)->where('condition', 'problem')->count(), 'maintenance' => Vehicle::inPortal()->where('active', true)->where('condition', 'maintenance')->count(),
            'pending' => VehicleRequest::whereHas('vehicle', fn ($q) => $q->inPortal())->where('status', 'pending')->count(), 'finding_open' => CaseRecord::where('kind', 'finding')->where('status', 'open')->count(),
            'finding_close' => CaseRecord::where('kind', 'finding')->where('status', 'close')->count(), 'verification' => CaseRecord::where('stage', 'awaiting_verification')->count(),
            'it_open' => CaseRecord::where('kind', 'it')->where('status', 'open')->count(), 'assets' => Asset::count(), 'asset_normal' => Asset::where('condition', 'normal')->count()],
            'campaigns' => Stocktake::withCount(['targets', 'targets as confirmed_count' => fn ($q) => $q->whereNotNull('confirmed_at')])->latest()->limit(4)->get(),
            'cases' => CaseRecord::with(['team', 'pic'])->where('status', 'open')->oldest()->limit(6)->get()]);
    }

    public function information(Request $r)
    {
        $manage = $r->user()->hasCapability('manage_information');
        $filters = $r->validate(['q' => 'nullable|string|max:160', 'kind' => 'nullable|in:training,achievement,announcement', 'published' => 'nullable|in:0,1']);
        $q = Information::latest();
        if (! $manage) {
            $q->where('published', true);
        } elseif ($r->filled('published')) {
            $q->where('published', $r->input('published') === '1');
        }
        if ($r->filled('kind')) {
            $q->where('kind', $r->input('kind'));
        }ListQuery::search($q, $r, ['title', 'description']);

        return Inertia::render('Information', ['records' => $q->paginate(25)->withQueryString(), 'filters' => $filters, 'canManage' => $manage]);
    }

    public function storeInformation(Request $r)
    {
        abort_unless($r->user()->hasCapability('manage_information'), 403);
        $d = $r->validate(['title' => 'required|string|max:160', 'kind' => 'required|in:training,achievement,announcement', 'description' => 'required|string|max:5000', 'starts_at' => 'nullable|date', 'location' => 'nullable|string|max:160', 'published' => 'required|boolean']);
        if (! empty($d['starts_at'])) {
            $d['starts_at'] = Carbon::parse($d['starts_at'], 'Asia/Jakarta')->utc();
        }
        DB::transaction(function () use ($r, $d) {
            $row = Information::create([...$d, 'created_by' => $r->user()->id]);
            AuditService::record($r->user(), 'information.created', $row);
        });

        return back()->with('success', UiText::translate('Informasi disimpan.'));
    }

    public function updateInformation(Request $r, Information $information)
    {
        abort_unless($r->user()->hasCapability('manage_information'), 403);
        $d = $r->validate(['title' => 'sometimes|required|string|max:160', 'kind' => 'sometimes|in:training,achievement,announcement', 'description' => 'sometimes|required|string|max:5000', 'starts_at' => 'nullable|date', 'location' => 'nullable|string|max:160', 'published' => 'sometimes|boolean']);
        if (! empty($d['starts_at'])) {
            $d['starts_at'] = Carbon::parse($d['starts_at'], 'Asia/Jakarta')->utc();
        }
        DB::transaction(function () use ($r, $d, $information) {
            $row = Information::lockForUpdate()->findOrFail($information->id);
            $row->update($d);
            AuditService::record($r->user(), 'information.updated', $row, ['published' => $row->published]);
        });

        return back()->with('success', UiText::translate('Informasi diperbarui.'));
    }

    public function notifications(Request $r)
    {
        $r->validate(['after' => 'nullable|integer|min:0']);
        if ($r->has('after')) {
            $q = PortalNotification::visibleTo($r->user());
            $items = (clone $q)->where('id', '>', $r->integer('after'))->orderBy('id')->limit(100)->get(['id', 'payload', 'read_at', 'created_at']);
            $cursor = (int) ($items->last()?->id ?? $r->integer('after'));

            return response()->json(['user_id' => $r->user()->id, 'items' => $items, 'cursor' => $cursor, 'has_more' => (clone $q)->where('id', '>', $cursor)->exists(), 'count' => (clone $q)->whereNull('read_at')->count()]);
        }
        $r->validate(['unread' => 'nullable|in:0,1', 'per_page' => 'nullable|integer|in:10,25,50', 'page' => 'nullable|integer|min:1']);
        $q = PortalNotification::visibleTo($r->user());
        $count = (clone $q)->whereNull('read_at')->count();
        if ($r->input('unread') === '1') {
            $q->whereNull('read_at');
        }
        $page = $q->orderByDesc('id')->paginate($r->integer('per_page', 50), ['id', 'payload', 'read_at', 'created_at'])->withQueryString();

        // The workspace frame polls this endpoint every 15 seconds; the two navigation counts ride along instead of a second request.
        $counts = $r->has('per_page') ? ['counts' => WorkCounts::for($r->user())] : [];

        return response()->json(['user_id' => $r->user()->id, 'items' => $page->items(), 'count' => $count, ...$counts, 'latest_id' => (int) PortalNotification::visibleTo($r->user())->max('id'), 'pagination' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'total' => $page->total(), 'per_page' => $page->perPage()]]);
    }

    public function readAllNotifications(Request $r)
    {
        $data = $r->validate(['through' => 'required|integer|min:0']);
        PortalNotification::visibleTo($r->user())->where('id', '<=', $data['through'])->whereNull('read_at')->update(['read_at' => now()]);

        return back()->with('success', 'Notifikasi telah ditandai sebagai dibaca.');
    }

    public function readNotification(Request $r, PortalNotification $notification)
    {
        abort_unless(PortalNotification::visibleTo($r->user())->whereKey($notification->id)->exists(), 403);
        $notification->update(['read_at' => $notification->read_at ?? now()]);

        return response()->json(['ok' => true]);
    }

    public function notificationPage(Request $r)
    {
        $r->validate(['unread' => 'nullable|in:0,1', 'page' => 'nullable|integer|min:1']);
        $q = PortalNotification::visibleTo($r->user());
        if ($r->input('unread') === '1') {
            $q->whereNull('read_at');
        }

        return Inertia::render('Notifications', ['records' => $q->orderByDesc('id')->paginate(25, ['id', 'payload', 'read_at', 'created_at'])->withQueryString(), 'latestId' => (int) PortalNotification::visibleTo($r->user())->max('id'), 'unread' => $r->input('unread') === '1']);
    }

    public function broadcast(Request $r, EventService $events)
    {
        $u = $r->user();
        abort_unless($u->isHead(), 403);
        $d = $r->validate(['title' => 'required|string|max:160', 'body' => 'required|string|max:2000']);
        DB::transaction(function () use ($u, $d, $events) {
            $q = User::where('active', true);
            if ($u->role_code !== 'BM') {
                $q->where('department', $u->department);
            }
            $audit = AuditEvent::create(['actor_id' => $u->id, 'action' => 'broadcast.created', 'subject_type' => 'User', 'subject_id' => $u->id, 'data' => ['scope' => $u->role_code === 'BM' ? 'branch' : $u->department, 'title' => $d['title']]]);
            $events->notify($q->pluck('id'), 'broadcast:'.$audit->id, $d['title'], $d['body'], '/beranda');
        });

        return back()->with('success', UiText::translate('Broadcast dikirim.'));
    }

    public function attachment(Request $r, Attachment $attachment)
    {
        $allowed = match ($attachment->owner_type) {
            'draft' => ($rec = PortalDraft::find($attachment->owner_id)) && $rec->user_id === $r->user()->id && $rec->state === 'active' && $rec->expires_at->isFuture() && app(DraftService::class)->check($r->user(), $rec->type, $rec->parent_id) !== false,
            'vehicle_request' => ($rec = VehicleRequest::find($attachment->owner_id)) && Access::vehicle($r->user(), $rec),
            'case' => ($rec = CaseRecord::find($attachment->owner_id)) && Access::case($r->user(), $rec),
            'asset' => ($rec = Asset::find($attachment->owner_id)) && Access::asset($r->user(), $rec),
            'showcase' => ($rec = EmployeeAchievement::find($attachment->owner_id)) && ($rec->published || $r->user()->hasCapability('manage_information')),
            'feedback' => ($rec = FeedbackReport::find($attachment->owner_id)) && $rec->visibleTo($r->user()),
            'feedback_comment' => ($rec = FeedbackComment::find($attachment->owner_id)) && $rec->report && $rec->report->visibleTo($r->user()),
            'transfer_proof' => $r->user()->managesTransferProofs() && $attachment->phase !== 'removed',
            default => false
        };
        abort_unless($allowed, 403);
        abort_unless(Storage::disk('local')->exists($attachment->path), 404);

        $headers = ['Cache-Control' => 'private, no-store', 'X-Content-Type-Options' => 'nosniff'];
        if ($attachment->owner_type === 'showcase') {
            $headers['Content-Security-Policy'] = "sandbox; default-src 'none'";
        }
        if ($r->boolean('download')) {
            return Storage::disk('local')->download($attachment->path, $attachment->original_name, $headers);
        }

        return Storage::disk('local')->response($attachment->path, $attachment->original_name, $headers);
    }

    public function letters(Request $r)
    {
        abort_unless($r->user()->role_code === 'SECRETARY' || $r->user()->isHead(), 403);

        return Inertia::render('Letters');
    }
}
