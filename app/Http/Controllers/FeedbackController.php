<?php

namespace App\Http\Controllers;

use App\Models\FeedbackReport;
use App\Models\User;
use App\Services\FeedbackService;
use App\Support\UiText;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class FeedbackController extends Controller
{
    private function visible(Request $r, FeedbackReport $f): void
    {
        abort_unless($f->visibleTo($r->user()), 403);
    }

    private function query(Request $r)
    {
        $d = $r->validate(['q' => 'nullable|string|max:160', 'status' => ['nullable', Rule::in(array_keys(FeedbackReport::STATUSES))], 'type' => ['nullable', Rule::in(array_keys(FeedbackReport::TYPES))], 'reporter' => 'nullable|integer', 'page' => 'nullable|string|max:240', 'archived' => 'nullable|boolean']);
        $q = FeedbackReport::with('reporter', 'guestApplicant')->visibleTo($r->user());
        if ($r->boolean('archived') && $r->user()->canManageFeedback()) {
            $q->whereNotNull('archived_at');
        } else {
            $q->whereNull('archived_at');
        }
        if (! empty($d['q'])) {
            $search = '%'.addcslashes($d['q'], '%_\\').'%';
            $q->where(fn ($q) => $q->where('title', 'ilike', $search)->orWhere('description', 'ilike', $search)->orWhere('scenario_code', 'ilike', $search));
        }
        foreach (['status', 'type', 'page'] as $key) {
            if (! empty($d[$key])) {
                $q->where($key, $d[$key]);
            }
        }
        if (! empty($d['reporter'])) {
            $q->where('reporter_id', $d['reporter']);
        }

        return $q->orderByDesc('id');
    }

    public function index(Request $r)
    {
        $base = FeedbackReport::query()->visibleTo($r->user());
        if ($r->boolean('archived') && $r->user()->canManageFeedback()) {
            $base->whereNotNull('archived_at');
        } else {
            $base->whereNull('archived_at');
        }
        $counts = (clone $base)->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        $pages = FeedbackReport::PAGES;
        foreach ((clone $base)->reorder()->distinct()->pluck('page') as $page) {
            $pages[$page] ??= $page;
        }

        return Inertia::render('Feedback', ['records' => $this->query($r)->paginate(20, ['*'], 'feedback_page')->withQueryString(), 'filters' => $r->only(['q', 'status', 'type', 'reporter', 'page', 'archived']), 'counts' => $counts, 'statuses' => FeedbackReport::STATUSES, 'types' => FeedbackReport::TYPES, 'canManage' => $r->user()->canManageFeedback(), 'reporters' => User::whereIn('id', (clone $base)->select('reporter_id'))->orderBy('name')->get(['id', 'name']), 'pages' => $pages]);
    }

    public function create()
    {
        return Inertia::render('FeedbackForm', ['record' => null, 'types' => FeedbackReport::TYPES, 'pages' => FeedbackReport::PAGES]);
    }

    public function edit(Request $r, FeedbackReport $feedback)
    {
        abort_unless(! $feedback->archived_at && $feedback->reporter_id === $r->user()->id && $feedback->status === 'backlog', 403);

        return Inertia::render('FeedbackForm', ['record' => $feedback->load('attachments'), 'types' => FeedbackReport::TYPES, 'pages' => FeedbackReport::PAGES + [$feedback->page => $feedback->page]]);
    }

    public function show(Request $r, FeedbackReport $feedback)
    {
        $this->visible($r, $feedback);

        return Inertia::render('FeedbackDetail', ['record' => $feedback->load(['reporter', 'guestApplicant', 'attachments', 'comments.author', 'comments.guestApplicant', 'comments.attachments', 'events.actor', 'events.guestApplicant']), 'statuses' => FeedbackReport::STATUSES, 'types' => FeedbackReport::TYPES, 'pages' => FeedbackReport::PAGES, 'canManage' => $r->user()->canManageFeedback()]);
    }

    public static function content(Request $r, bool $update = false, ?array $publicPages = null): array
    {
        $pages = array_keys($publicPages ?? FeedbackReport::PAGES);
        if ($update && $r->route('feedback') instanceof FeedbackReport) {
            $pages[] = $r->route('feedback')->page;
        }
        $d = $r->validate(['type' => ['required', Rule::in(array_keys(FeedbackReport::TYPES))], 'title' => 'required|string|min:3|max:160', 'description' => 'required|string|min:5|max:5000', 'page' => ['required', 'string', 'max:240', Rule::in($pages)], 'scenario_code' => 'nullable|string|max:100', 'steps' => 'nullable|string|min:5|max:5000', 'actual_result' => 'nullable|string|min:3|max:5000', 'expected_result' => 'nullable|required_if:type,bug|string|min:3|max:5000', 'submission_key' => ($update ? 'nullable' : 'required').'|uuid', 'revision' => ($update ? 'required' : 'nullable').'|integer|min:1', 'photos' => 'nullable|array|max:5', 'photos.*' => 'required|image|mimes:jpg,jpeg,png,webp|max:10240', 'remove_photos' => 'nullable|array|max:5', 'remove_photos.*' => 'integer']);

        return collect($d)->except(['photos', 'remove_photos'])->all();
    }

    public function store(Request $r, FeedbackService $s)
    {
        $f = $s->create($r->user(), $this->content($r), $r->file('photos', []));

        return redirect('/feedback/'.$f->id)->with('success', UiText::translate('Feedback tersimpan.'));
    }

    public function update(Request $r, FeedbackReport $feedback, FeedbackService $s)
    {
        $s->update($r->user(), $feedback, $this->content($r, true), $r->file('photos', []), $r->input('remove_photos', []));

        return redirect('/feedback/'.$feedback->id)->with('success', UiText::translate('Feedback tersimpan.'));
    }

    public function comment(Request $r, FeedbackReport $feedback, FeedbackService $s)
    {
        $d = $r->validate(['body' => 'required|string|min:3|max:5000', 'submission_key' => 'required|uuid', 'photos' => 'nullable|array|max:5', 'photos.*' => 'required|image|mimes:jpg,jpeg,png,webp|max:10240']);
        $this->visible($r, $feedback);
        $s->comment($r->user(), $feedback, $d, $r->file('photos', []));

        return back()->with('success', UiText::translate('Komentar tersimpan.'));
    }

    public function status(Request $r, FeedbackReport $feedback, FeedbackService $s)
    {
        abort_unless($r->user()->canManageFeedback(), 403);
        $d = $r->validate(['revision' => 'required|integer|min:1', 'status' => ['required', Rule::in(array_keys(FeedbackReport::STATUSES))], 'note' => 'nullable|string|max:5000']);
        $s->change($r->user(), $feedback, $d['revision'], 'status', $d['status'], $d['note'] ?? null);

        return back()->with('success', UiText::translate('Status feedback tersimpan.'));
    }

    public function archive(Request $r, FeedbackReport $feedback, FeedbackService $s)
    {
        abort_unless($r->user()->canManageFeedback(), 403);
        $d = $r->validate(['revision' => 'required|integer|min:1', 'archived' => 'required|boolean', 'note' => 'required|string|min:3|max:5000']);
        $s->change($r->user(), $feedback, $d['revision'], 'archive', $d['archived'] ? '1' : '0', $d['note']);

        return back()->with('success', UiText::translate('Arsip feedback diperbarui.'));
    }

    public function export(Request $r)
    {
        abort_unless($r->user()->canManageFeedback(), 403);
        $r->validate(['format' => 'required|in:md,csv']);
        $query = $this->query($r)->with(['attachments', 'comments.author', 'comments.guestApplicant', 'comments.attachments', 'events.actor', 'events.guestApplicant']);
        $format = $r->input('format');

        return response()->streamDownload(function () use ($query, $format) {
            $out = fopen('php://output', 'w');
            if ($format === 'csv') {
                fwrite($out, "\xEF\xBB\xBF");
                fputcsv($out, ['ID', 'Tanggal WIB', 'Jenis', 'Status', 'Judul', 'Uraian', 'Pelapor', 'Halaman', 'Skenario', 'Sumber', 'Langkah', 'Aktual', 'Harapan', 'Komentar', 'Riwayat', 'Bukti'], ',', '"', '');
            } else {
                fwrite($out, "# Feedback prepilot ADM\n\n");
            }
            foreach ($query->lazy(100) as $f) {
                $commentText = $f->comments->map(fn ($c) => $c->created_at->timezone('Asia/Jakarta')->format('Y-m-d H:i').' · '.($c->author ?? $c->guestApplicant)?->name.': '.$c->body)->implode("\n");
                $events = $f->events->map(fn ($e) => $e->created_at->timezone('Asia/Jakarta')->format('Y-m-d H:i').' · '.($e->actor ?? $e->guestApplicant)?->name.' · '.$e->action.' · '.json_encode($e->data, JSON_UNESCAPED_UNICODE).' · '.$e->note)->implode("\n");
                $proof = $f->attachments->concat($f->comments->flatMap(fn ($c) => $c->attachments))->map(fn ($a) => '/attachments/'.$a->id.' · '.$a->original_name.' · SHA256 '.$a->sha256)->implode("\n");
                $cells = [$f->id, $f->created_at->timezone('Asia/Jakarta')->format('Y-m-d H:i'), FeedbackReport::TYPES[$f->type], FeedbackReport::STATUSES[$f->status], $f->title, $f->description, ($f->reporter ?? $f->guestApplicant)?->name, $f->page, $f->scenario_code, $f->source, $f->steps, $f->actual_result, $f->expected_result, $commentText, $events, $proof];
                if ($format === 'csv') {
                    fputcsv($out, array_map(fn ($v) => preg_match('/^[\s]*[=+@-]/u', (string) $v) ? "'".$v : $v, $cells), ',', '"', '');
                } else {
                    fwrite($out, '## FB-'.$f->id.' · '.$f->title."\n\n".'Status: '.FeedbackReport::STATUSES[$f->status].' · '.($f->reporter ?? $f->guestApplicant)?->name.' · '.$f->page.' · '.$f->source.' · '.$f->scenario_code."\n\n".$f->description."\n\nLangkah:\n".$f->steps."\n\nAktual:\n".$f->actual_result."\n\nHarapan:\n".$f->expected_result."\n\nKomentar:\n".$commentText."\n\nRiwayat:\n".$events."\n\nBukti:\n".$proof."\n\n");
                }
            }
            fclose($out);
        }, 'feedback-'.now()->timezone('Asia/Jakarta')->format('Y-m-d-His').'.'.$format, ['Content-Type' => $format === 'csv' ? 'text/csv; charset=UTF-8' : 'text/markdown; charset=UTF-8', 'Cache-Control' => 'private, no-store']);
    }
}
