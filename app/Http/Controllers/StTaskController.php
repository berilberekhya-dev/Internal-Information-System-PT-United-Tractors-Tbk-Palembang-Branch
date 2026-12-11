<?php

namespace App\Http\Controllers;

use App\Models\StRequest;
use App\Services\St\Directory;
use App\Services\St\Identity;
use App\Services\St\ReminderPolicy;
use App\Services\St\Workflow;
use Carbon\CarbonImmutable as Clock;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Symfony\Component\Process\Exception\ExceptionInterface;
use Symfony\Component\Process\Process;

class StTaskController extends Controller
{
    private function scope(Request $r): array
    {
        $staff = Directory::staff($r->user());
        abort_unless($staff, 403);
        $q = StRequest::where('branch', $staff->branch);
        $cashier = $staff->duty === 'CASHIER';
        if (! $cashier) {
            $q->whereHas('steps', fn ($steps) => $steps->where('user_id', $staff->user_id)->where('role', $staff->duty)->whereIn('status', ['approved', 'rejected', 'pending']));
        }

        return [$q, $cashier ? 'cashier' : 'approver'];
    }

    public function index(Request $r)
    {
        [$q,$mode] = $this->scope($r);

        return $this->listing($r, $q, $mode);
    }

    public function listing(Request $r, Builder $q, string $mode)
    {
        $f = $r->validate(['q' => 'nullable|string|max:160', 'status' => 'nullable|in:pending,approved,rejected,ready,awaiting_cashout,completed,completed_week',
            'department' => 'nullable|string|max:80', 'stage' => 'nullable|in:SUPERVISOR,SDH,PDH,BM,ADH', 'approver' => 'nullable|string|max:160',
            'from' => 'nullable|date_format:Y-m-d', 'to' => 'nullable|date_format:Y-m-d', 'sort' => 'nullable|in:departure,oldest,newest,target',
            'urgency' => 'nullable|in:overdue,near,delayed,target', 'age' => 'nullable|in:1,2,3,4']);
        $today = Clock::now(config('st.timezone'))->startOfDay();
        $close = $today->addDays(config('st.approval_target_days'))->toDateString();
        $late = Clock::now()->subHours(config('st.day_three_hours'));
        $cashDate = $today->addDays(config('st.cashier_target_days'))->toDateString();
        $pastCutoff = Clock::now(config('st.timezone'))->gte($today->setTimeFromTimeString(config('st.cashier_cutoff')));
        $target = fn ($b) => $b->where(fn ($a) => $a->where('approval', 'pending')->where('departure', '<', $close))
            ->orWhere(fn ($a) => $a->whereIn('execution', ['ready', 'awaiting_cashout'])->where('departure', $pastCutoff ? '<=' : '<', $cashDate));
        $counts = ['total' => (clone $q)->count()];
        foreach (['pending', 'approved', 'rejected'] as $status) {
            $count = clone $q;
            if ($mode === 'approver') {
                $count->whereHas('steps', fn ($s) => $s->where('user_id', $r->user()->id)->where('status', $status));
            } else {
                $count->where('approval', $status);
            }
            $counts[$status] = $count->count();
        }
        foreach (['ready', 'awaiting_cashout', 'completed'] as $status) {
            $counts[$status] = (clone $q)->where('execution', $status)->count();
        }
        // Selesai 7 hari terakhir: completed, with the completion event inside the last seven days (spec 03).
        $week = fn ($b) => $b->where('execution', 'completed')->whereExists(fn ($e) => $e->selectRaw('1')->from('st_events')->whereColumn('st_events.request_id', 'st_requests.id')
            ->where('st_events.kind', 'completed')->where('st_events.created_at', '>=', now()->subDays(7)));
        $counts['completed_week'] = (clone $q)->where($week)->count();
        $unresolved = fn ($b) => $b->whereNotIn('execution', ['completed', 'not_applicable']);
        $near = fn ($b) => $unresolved($b)->whereBetween('departure', [$today->toDateString(), $close]);
        $overdue = fn ($b) => $unresolved($b)->where('departure', '<', $today->toDateString());
        $delayed = fn ($b) => $b->whereHas('steps', fn ($s) => $s->where('status', 'pending')->where('activated_at', '<=', $late));
        foreach (['near' => $near, 'overdue' => $overdue, 'delayed' => $delayed, 'target' => $target] as $key => $filter) {
            $counts[$key] = (clone $q)->where($filter)->count();
        }
        if ($urgency = $f['urgency'] ?? null) {
            $q->where(['near' => $near, 'overdue' => $overdue, 'delayed' => $delayed, 'target' => $target][$urgency]);
        }
        if ($term = $f['q'] ?? null) {
            $q->where(fn ($b) => $b->where('reference', 'ilike', '%'.$term.'%')->orWhere('nrp', 'ilike', '%'.$term.'%')->orWhere('name', 'ilike', '%'.$term.'%')
                ->orWhereIn('id', DB::table('work_refs')->where('kind', 'surat-tugas')->where('nomor', 'ilike', '%'.$term.'%')->select('record_id')));
        }
        if ($status = $f['status'] ?? null) {
            if ($status === 'completed_week') {
                $q->where($week);
            } elseif (in_array($status, ['ready', 'awaiting_cashout', 'completed'])) {
                $q->where('execution', $status);
            } elseif ($mode === 'approver') {
                $q->whereHas('steps', fn ($s) => $s->where('user_id', $r->user()->id)->where('status', $status));
            } else {
                $q->where('approval', $status);
            }
        }
        if ($age = $f['age'] ?? null) {
            $q->where('submitted_at', '<=', now()->subDays((int) $age - 1));
            if ((int) $age < 4) {
                $q->where('submitted_at', '>', now()->subDays((int) $age));
            }
        }
        foreach (['from' => '>=', 'to' => '<='] as $key => $op) {
            if (! empty($f[$key])) {
                $q->where('departure', $op, $f[$key]);
            }
        }
        if ($f['department'] ?? null) {
            $q->where('department', $f['department']);
        }
        if (($f['stage'] ?? null) || ($f['approver'] ?? null)) {
            $q->whereHas('steps', fn ($s) => $s->where('status', 'pending')->when($f['stage'] ?? null, fn ($s, $v) => $s->where('role', $v))
                ->when($f['approver'] ?? null, fn ($s, $v) => $s->where('assigned_name', 'ilike', '%'.$v.'%')));
        }
        $sort = $f['sort'] ?? ($mode === 'mine' ? 'newest' : ($mode === 'cashier' ? 'target' : 'departure'));
        if ($sort === 'target') {
            // The Cashier works what is past its target first, then what departs next (spec 03); finished and rejected requests go last.
            $q->orderByRaw("case when execution in ('completed', 'not_applicable') or approval = 'rejected' then 2 when departure < ? then 0 else 1 end", [$today->toDateString()]);
        }
        if (in_array($sort, ['departure', 'target'], true)) {
            $q->orderBy('departure');
        }
        $page = $q->with('steps')->orderBy('submitted_at', $sort === 'newest' ? 'desc' : 'asc')->orderBy('id')->paginate(20)->withQueryString();
        if (! $r->is('public/*')) {
            $refs = \App\Services\WorkReference::forMany($page->getCollection()->map(fn ($m) => ['kind' => 'surat-tugas', 'record_id' => $m->id])->all());
            $page->getCollection()->each(fn ($m) => $m->setAttribute('nomor', $refs['surat-tugas:'.$m->id] ?? null));
        }

        return Inertia::render($r->is('public/*') ? 'Public/StList' : 'StList', ['records' => $page, 'mode' => $mode, 'counts' => $counts, 'filters' => $f]);
    }

    /** The canonical address /pekerjaan/{nomor}: the requester sees their own request, staff see what their role may see; anyone else gets a 404. */
    public function open(Request $r, int $id)
    {
        $person = Identity::person($r);
        $own = $person ? StRequest::where('person_id', $person->id)->where('email', $person->email)->find($id) : null;
        if ($own) {
            return $this->display($r, $own, 'mine');
        }
        [$q, $mode] = $this->scope($r);

        return $this->display($r, $q->findOrFail($id), $mode);
    }

    public function show(Request $r, int $id)
    {
        [$q,$mode] = $this->scope($r);

        return $this->display($r, $q->findOrFail($id), $mode);
    }

    public function display(Request $r, StRequest $st, string $mode)
    {
        $policy = app(ReminderPolicy::class);
        $st->load('steps');
        $now = Clock::now();
        $events = DB::table('st_events')->where('request_id', $st->id)->orderBy('id');
        if ($mode !== 'cashier') {
            $events->whereNotIn('kind', ['pdf_download', 'pdf_print']);
        }
        $outstanding = $st->approval === 'pending' || in_array($st->execution, ['ready', 'awaiting_cashout']);
        $staff = $mode !== 'mine';

        return Inertia::render($r->is('public/*') ? 'Public/StDetail' : 'StDetail', [
            'nomor' => \App\Services\WorkReference::for('surat-tugas', $st->id), 'record' => $st, 'mode' => $mode, 'actorId' => $staff ? $r->user()->id : null, 'events' => $events->get(['kind', 'actor_name', 'note', 'external_reference', 'created_at']),
            'monitor' => $staff ? ['days' => $policy->days($st->departure, $now), 'tier' => $st->approval === 'approved' ? 3 : $policy->tier($st->submitted_at, $st->departure, $now),
                'interval' => $st->approval === 'approved' ? config('st.cashier_repeat_hours') : config('st.repeat_hours'),
                'window' => $policy->window($st->submitted_at, $now), 'next' => $outstanding ? DB::table('st_streams')->where('request_id', $st->id)->where('kind', '!=', 'submission')->min('next_at') : null] : null,
            'deliveries' => $mode === 'cashier' ? DB::table('st_deliveries')->where('request_id', $st->id)->latest('id')->get(['title', 'state', 'created_at', 'scheduled_at', 'attempted_at', 'delivered_at', 'attempts']) : [],
        ]);
    }

    public function decision(Request $r, int $id, Workflow $workflow)
    {
        $data = $r->validate(['decision' => 'required|in:approved,rejected', 'step' => 'required|integer', 'decision_key' => 'nullable|uuid', 'note' => ($r->input('decision') === 'rejected' ? 'required|min:30' : 'nullable').'|string|max:500', 'confirmed' => 'accepted']);
        $workflow->decide($r->user(), $id, $data['step'], $data['decision'], $data['note'] ?? null, $data['decision_key'] ?? null);

        return redirect(\App\Services\WorkItems::href('surat-tugas', $id, \App\Services\WorkReference::for('surat-tugas', $id)))->with('success', 'Keputusan persetujuan telah tercatat.');
    }

    public function checkpoint(Request $r, int $id, Workflow $workflow)
    {
        $data = $r->validate(['kind' => 'required|in:processed,completed', 'confirmed' => 'accepted', 'external_reference' => 'nullable|string|max:160', 'note' => 'nullable|string|max:500']);
        $workflow->checkpoint($r->user(), $id, $data['kind'], $data['external_reference'] ?? null, $data['note'] ?? null);

        return redirect(\App\Services\WorkItems::href('surat-tugas', $id, \App\Services\WorkReference::for('surat-tugas', $id)))->with('success', 'Konfirmasi Cashier telah tercatat.');
    }

    public function pdf(Request $r, int $id, string $mode)
    {
        [$q,$access] = $this->scope($r);
        abort_unless($access === 'cashier', 403);
        $st = $q->with('steps')->findOrFail($id);
        abort_unless($st->approval === 'approved' && $st->steps->every(fn ($s) => $s->status === 'approved'), 409, 'Formulir tersedia setelah persetujuan akhir ADH.');
        $process = new Process([config('st.pdf_python'), base_path('scripts/st-pdf.py')], base_path(), null, json_encode($st, JSON_THROW_ON_ERROR), 20);
        try {
            $process->run();
        } catch (ExceptionInterface) {
            abort(503, 'Perender PDF tidak tersedia. Hubungi pengelola portal.');
        }
        abort_unless($process->isSuccessful() && str_starts_with($process->getOutput(), '%PDF-'), 503, 'Perender PDF belum tersedia. Hubungi pengelola portal.');
        Workflow::event($st, 'pdf_'.$mode, $r->user());

        return response($process->getOutput(), 200, ['Content-Type' => 'application/pdf', 'Content-Disposition' => ($mode === 'print' ? 'inline' : 'attachment').'; filename="Permohonan-ST-'.$st->reference.'.pdf"', 'Cache-Control' => 'private, no-store']);
    }
}
