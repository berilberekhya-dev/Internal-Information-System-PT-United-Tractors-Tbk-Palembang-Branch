<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\CaseRecord;
use App\Models\Team;
use App\Services\CaseService;
use App\Services\DraftService;
use App\Support\Access;
use App\Support\UiText;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class CaseController extends Controller
{
    public function index(Request $r)
    {
        $u = $r->user();
        if ($r->input('action') === 'create') {
            return redirect('/cases/create?kind='.($r->input('kind') === 'it' ? 'it' : 'finding'));
        }
        $filters = $r->validate(['scope' => 'nullable|in:mine,team,all', 'kind' => 'nullable|in:finding,it,all', 'status' => 'nullable|in:open,close', 'q' => 'nullable|string|max:160', 'stage' => 'nullable|in:assigned,in_progress,awaiting_verification,closed', 'assigned' => 'nullable|in:me', 'actionable' => 'nullable|in:1', 'sort' => 'nullable|in:oldest,newest']);
        $scope = $filters['scope'] ?? ($u->isHead() ? 'all' : ($u->teams()->exists() ? 'team' : 'mine'));
        $canTeam = $u->teams()->exists();
        abort_unless($scope !== 'all' || $u->isHead(), 403);
        abort_unless($scope !== 'team' || $canTeam, 403);
        $q = CaseRecord::with(['reporter', 'guestApplicant', 'team', 'pic'])->latest();
        if ($scope === 'mine') {
            $q->where('reporter_id', $u->id);
        } elseif ($scope === 'team') {
            $q->whereIn('team_id', $u->teams()->pluck('teams.id'));
        }
        if ($r->filled('q')) {
            $q->where('title', 'ilike', '%'.str_replace(['%', '_'], ['\\%', '\\_'], $r->input('q')).'%');
        }
        if ($r->filled('stage')) {
            $q->where('stage', $r->input('stage'));
        }
        if ($r->input('assigned') === 'me') {
            $q->where('pic_id', $u->id);
        }
        if ($r->input('actionable') === '1') {
            $q->where('status', 'open')->where('stage', 'in_progress');
        }
        // DEC-067: queues (team/all) read oldest first unless the user picks another order.
        if (($r->input('sort') ?? ($scope === 'mine' ? 'newest' : 'oldest')) === 'oldest') {
            $q->reorder()->oldest('created_at')->orderBy('id');
        }
        if ($r->filled('kind') && $r->input('kind') !== 'all') {
            $q->where('kind', $r->input('kind'));
        }if ($r->filled('status')) {
            $q->where('status', $r->input('status'));
        }

        return Inertia::render('Cases', ['records' => $q->paginate(25)->withQueryString(), 'teams' => Team::orderBy('name')->get(), 'assets' => Asset::where(fn ($q) => $q->where('user_id', $u->id)->orWhere('pic_id', $u->id))->get(), 'filters' => [...$r->only('kind', 'status', 'q', 'stage', 'assigned', 'actionable', 'sort'), 'scope' => $scope], 'canTeam' => $canTeam, 'canAll' => $u->isHead()]);
    }

    public function create(Request $r)
    {
        $kind = $r->validate(['kind' => 'nullable|in:finding,it'])['kind'] ?? 'finding';
        $u = $r->user();

        return Inertia::render('CaseCreate', ['kind' => $kind, 'teams' => Team::orderBy('name')->get(),
            'draft' => app(DraftService::class)->forPage($u, $r->input('draft'), $kind, null)]);
    }

    public static function submissionRules(): array
    {
        return ['kind' => 'required|in:finding,it', 'team_id' => 'required_if:kind,finding|nullable|exists:teams,id', 'title' => 'required|string|min:3|max:160', 'description' => 'required|string|min:5|max:5000', 'location' => 'nullable|string|max:160', 'asset_id' => 'prohibited_if:kind,it|nullable|exists:assets,id', 'device_type' => ['required_if:kind,it', 'nullable', Rule::in(['PC', 'Notebook', 'Printer', 'PDT', 'UPS', 'Monitor', 'Smartphone', 'other'])], 'device_type_other' => 'required_if:device_type,other|prohibited_unless:device_type,other|nullable|string|max:100', 'draft_id' => 'nullable|integer|min:1', 'draft_revision' => 'required_with:draft_id|nullable|integer|min:1', 'photos' => 'nullable|array|max:8', 'photos.*' => 'image|mimes:jpg,jpeg,png,webp|max:10240'];
    }

    public function store(Request $r, CaseService $s)
    {
        $d = $r->validate(self::submissionRules());
        if (! empty($d['draft_id'])) {
            $url = app(DraftService::class)->consume($r->user(), $d['draft_id'], $d['draft_revision'], $d['kind'], null, function ($saved) use ($r, $s, $d) {
                $photos = [...$saved, ...$r->file('photos', [])];
                abort_if(count($photos) > 8, 422);

                return '/cases/'.$s->create($r->user(), $d, $photos)->id;
            });

            return redirect($url)->with('submitted', true)->with('success', UiText::translate('Laporan terkirim.'));
        }
        $c = $s->create($r->user(), $d, $r->file('photos', []));

        return redirect('/cases/'.$c->id)->with('submitted', true)->with('success', UiText::translate('Laporan terkirim.'));
    }

    public function show(Request $r, CaseRecord $caseRecord)
    {
        abort_unless(Access::case($r->user(), $caseRecord), 403);

        return Inertia::render('CaseDetail', ['record' => $caseRecord->load(['reporter', 'guestApplicant', 'team.users', 'pic', 'asset', 'events.actor', 'events.guestApplicant', 'attachments']),
            'teams' => Team::orderBy('name')->get(), 'canWork' => Access::caseWork($r->user(), $caseRecord), 'canVerify' => $caseRecord->reporter_id === $r->user()->id, 'draft' => app(DraftService::class)->forPage($r->user(), $r->input('draft'), 'resolution', $caseRecord->id)]);
    }

    public function assign(Request $r, CaseRecord $caseRecord, CaseService $s)
    {
        $d = $r->validate(['pic_id' => 'required|integer|exists:users,id']);
        $result = $s->assign($r->user(), $caseRecord, $d['pic_id']);

        return back()->with('success', UiText::translate(match ($result) {
            'unchanged' => 'PIC tersebut sudah ditugaskan.',
            'pic_reassigned' => 'PIC dialihkan.',
            default => 'PIC ditetapkan.',
        }));
    }

    public function reassign(Request $r, CaseRecord $caseRecord, CaseService $s)
    {
        $d = $r->validate(['team_id' => 'required|exists:teams,id', 'reason' => 'required|string|min:3|max:2000']);
        $s->reassign($r->user(), $caseRecord, $d['team_id'], $d['reason']);

        return redirect('/cases')->with('success', UiText::translate('Laporan dialihkan.'));
    }

    public function resolve(Request $r, CaseRecord $caseRecord, CaseService $s)
    {
        $d = $r->validate(['resolution' => 'required|string|min:5|max:5000', 'draft_id' => 'nullable|integer|min:1', 'draft_revision' => 'required_with:draft_id|nullable|integer|min:1', 'photos' => ($caseRecord->kind === 'it' ? 'nullable|array|max:8' : 'required_without:draft_id|nullable|array|min:1|max:8'), 'photos.*' => 'image|mimes:jpg,jpeg,png,webp|max:10240']);
        if (! empty($d['draft_id'])) {
            $url = app(DraftService::class)->consume($r->user(), $d['draft_id'], $d['draft_revision'], 'resolution', $caseRecord->id, function ($saved) use ($r, $s, $d, $caseRecord) {
                $photos = [...$saved, ...$r->file('photos', [])];
                abort_if(count($photos) > 8, 422);
                $s->resolve($r->user(), $caseRecord, $d['resolution'], $photos);

                return '/cases/'.$caseRecord->id;
            });

            return redirect($url)->with('success', UiText::translate('Hasil dikirim untuk verifikasi.'));
        }
        $s->resolve($r->user(), $caseRecord, $d['resolution'], $r->file('photos', []));

        return back()->with('success', UiText::translate('Hasil dikirim untuk verifikasi.'));
    }

    public function verify(Request $r, CaseRecord $caseRecord, CaseService $s)
    {
        $d = $r->validate(['accepted' => 'required|boolean', 'reason' => 'nullable|string|max:2000']);
        $s->verify($r->user(), $caseRecord, (bool) $d['accepted'], $d['reason'] ?? null);

        return back()->with('success', $d['accepted'] ? UiText::translate('Laporan ditutup.') : UiText::translate('Hasil dikembalikan untuk pengerjaan.'));
    }
}
