<?php

namespace App\Http\Controllers;

use App\Models\CaseRecord;
use App\Models\PortalDraft;
use App\Models\PortalNotification;
use App\Models\User;
use App\Models\Vehicle;
use App\Services\DraftService;
use App\Services\RoleBlock;
use App\Services\St\Directory;
use App\Services\WorkItems;
use App\Services\WorkReference;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;

/** Beranda, Kotak masuk and the canonical /pekerjaan/{nomor} address (spec 02). Reads only: every action stays with its module. */
class WorkController extends Controller
{
    public function home(Request $r)
    {
        $u = $r->user();
        $staff = Schema::hasTable('st_people') ? Directory::staff($u) : null;
        $approver = $u->role_code === 'ADH' || ($staff && $staff->duty !== 'CASHIER')
            || Vehicle::inPortal()->where('active', true)->where(fn ($q) => $q->where('approver_id', $u->id)->orWhere('backup_approver_id', $u->id))->exists();

        return Inertia::render('Home', [...$this->lists($u), 'lead' => $approver ? 'approver' : 'other',
            'drafts' => PortalDraft::where('user_id', $u->id)->where('state', 'active')->where('expires_at', '>', now())->latest()->get()->map(fn ($d) => app(DraftService::class)->present($d))]);
    }

    /** The three lists again, for the 15 second refresh; plain JSON so a missed poll never looks like a failed page visit. */
    public function homeData(Request $r)
    {
        return response()->json($this->lists($r->user()))->header('Cache-Control', 'no-store, private');
    }

    private function lists(User $u): array
    {
        return ['perluTindakan' => WorkItems::myTurn($u, 20), 'sedangBerjalan' => WorkItems::running($u, 5), 'blokPeran' => RoleBlock::for($u), 'diperbarui' => now()->toIso8601String()];
    }

    public function inbox(Request $r)
    {
        $r->validate(['tab' => 'nullable|in:tindakan,info', 'unread' => 'nullable|in:0,1', 'page' => 'nullable|integer|min:1']);
        $u = $r->user();
        $unread = $r->input('unread') === '1';
        $all = PortalNotification::visibleTo($u)->orderByDesc('id')->limit(500)->get(['id', 'dedupe_key', 'payload', 'read_at', 'created_at']);
        $caseIds = $all->filter(fn ($n) => str_starts_with($n->dedupe_key, 'case.'))->map(fn ($n) => (int) (explode(':', $n->dedupe_key)[1] ?? 0))->unique()->all();
        $caseKinds = $caseIds ? CaseRecord::whereIn('id', $caseIds)->pluck('kind', 'id')->all() : [];
        $turn = WorkItems::myTurnKeys($u);

        $rows = $all->map(function ($n) use ($caseKinds, $turn) {
            $item = WorkItems::itemOfNotification($n->dedupe_key, $n->payload['href'] ?? null, $caseKinds);

            return ['model' => $n, 'item' => $item, 'key' => $item ? $item['kind'].':'.$item['record_id'] : null, 'tindakan' => $item && isset($turn[$item['kind'].':'.$item['record_id']])];
        });
        // Perlu tindakan: the newest notification of each item that is still the viewer's turn. Everything else is Info; the older
        // notices of an item that waits for the viewer stay out of Info until its work is done.
        $tindakan = $rows->where('tindakan', true)->unique('key')->values();
        $info = $rows->reject(fn ($row) => $row['tindakan'])->values();
        $tab = $r->input('tab') ?: ($tindakan->isNotEmpty() ? 'tindakan' : 'info');
        $shown = ($tab === 'tindakan' ? $tindakan : $info)->when($unread, fn ($c) => $c->filter(fn ($row) => $row['model']->read_at === null))->values();
        $perPage = 25;
        $page = max(1, (int) $r->input('page', 1));
        $slice = $shown->forPage($page, $perPage);

        $nomors = WorkReference::forMany($slice->pluck('item')->filter()->all());
        $reminders = Schema::hasTable('st_streams') ? DB::table('st_streams')->where('user_id', $u->id)->whereNotNull('next_at')->pluck('next_at', 'request_id')->all() : [];
        $data = $slice->map(function ($row) use ($nomors, $reminders, $tab) {
            $n = $row['model'];
            $item = $row['item'];

            return ['id' => $n->id, 'payload' => $n->payload, 'read_at' => $n->read_at, 'created_at' => $n->created_at,
                'type' => $item['kind'] ?? null, 'nomor' => $item ? ($nomors[$item['kind'].':'.$item['record_id']] ?? null) : null,
                'reminder' => $tab === 'tindakan' && $item && $item['kind'] === 'surat-tugas' && isset($reminders[$item['record_id']]) ? Carbon::parse($reminders[$item['record_id']])->utc()->toIso8601String() : null];
        })->values();
        $records = new LengthAwarePaginator($data, $shown->count(), $perPage, $page, ['path' => $r->url(), 'query' => $r->query()]);

        return Inertia::render('Notifications', ['tab' => $tab, 'unread' => $unread, 'counts' => ['tindakan' => $tindakan->count(), 'info' => $info->filter(fn ($row) => $row['model']->read_at === null)->count()],
            'records' => $records, 'latestId' => (int) $all->max('id')]);
    }

    /** The one canonical address of a work item. It answers with the module page until the Detail template reaches that module. */
    public function resolve(Request $r, string $nomor)
    {
        $found = WorkReference::resolve($nomor);
        abort_unless($found, 404);
        if ($found['kind'] === 'surat-tugas') {
            return app(StTaskController::class)->open($r, $found['record_id']);   // the page itself answers here, no redirect
        }

        return redirect(WorkItems::modulePath($found['kind'], $found['record_id'], $r->user()));
    }
}
