<?php

namespace App\Http\Controllers;

use App\Models\Letter;
use App\Models\User;
use App\Services\AuditService;
use App\Support\UiText;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class LetterController extends Controller
{
    public const TYPES = ['LUT', 'MEMO', 'SK', 'SP', 'SD'];

    public const DEPARTMENTS = ['ADM', 'PARTS', 'SERVICE', 'OTHERS'];

    private function manages(User $user): bool
    {
        return $user->role_code === 'SECRETARY';
    }

    private function readsAll(User $user): bool
    {
        return $this->manages($user) || $user->role_code === 'ADH';
    }

    private function read(Request $r, Letter $letter): void
    {
        abort_unless($this->readsAll($r->user()) || $letter->created_by === $r->user()->id, 403);
    }

    public function index(Request $r)
    {
        $filters = $r->validate(['q' => 'nullable|string|max:200', 'year' => 'nullable|integer|between:1,9999', 'type' => ['nullable', Rule::in(self::TYPES)], 'department' => ['nullable', Rule::in(self::DEPARTMENTS)], 'status' => ['nullable', Rule::in(['active', 'voided', 'legacy'])], 'from' => 'nullable|date_format:Y-m-d', 'until' => 'nullable|date_format:Y-m-d'.($r->filled('from') ? '|after_or_equal:from' : '')]);
        $q = Letter::query()->when(! $this->readsAll($r->user()), fn ($q) => $q->where('created_by', $r->user()->id));
        if ($r->filled('q')) {
            $term = '%'.str_replace(['%', '_'], ['\\%', '\\_'], $r->input('q')).'%';
            $q->where(fn ($q) => $q->where('number', 'ilike', $term)->orWhere('subject', 'ilike', $term)->orWhere('recipient', 'ilike', $term)->orWhere('applicant_name', 'ilike', $term));
        }
        if ($r->filled('year')) {
            $q->whereYear('on', $r->integer('year'));
        }
        foreach (['type' => 'letter_type', 'department' => 'department'] as $filter => $column) {
            if ($r->filled($filter)) {
                $q->where($column, $r->input($filter));
            }
        }
        if ($r->input('status') === 'active') {
            $q->whereNull('voided_at');
        } elseif ($r->input('status') === 'voided') {
            $q->whereNotNull('voided_at');
        } elseif ($r->input('status') === 'legacy') {
            $q->where('automatic_number', false);
        }
        foreach (['from' => '>=', 'until' => '<='] as $filter => $operator) {
            if ($r->filled($filter)) {
                $q->whereDate('on', $operator, $r->input($filter));
            }
        }

        return Inertia::render('Letters', ['records' => $q->orderByDesc('created_at')->orderByDesc('id')->paginate(25)->withQueryString(), 'filters' => $filters, 'canManage' => $this->manages($r->user()), 'canReadAll' => $this->readsAll($r->user()), 'registered' => $r->session()->get('registered_letter')]);
    }

    public function create(Request $r)
    {
        return Inertia::render('LetterCreate');
    }

    public function show(Request $r, Letter $letter)
    {
        $this->read($r, $letter);

        if ($r->expectsJson() && ! $r->headers->has('X-Inertia')) {
            return response()->json(['record' => $letter->load('events.actor:id,name'), 'canManage' => $this->manages($r->user())]);
        }

        return Inertia::render('LetterDetail', ['record' => $letter->load('events.actor:id,name'), 'canManage' => $this->manages($r->user())]);
    }

    private function fields(Request $r, bool $legacy = false): array
    {
        foreach (['applicant_name', 'subject', 'recipient'] as $field) {
            if (is_string($r->input($field))) {
                $r->merge([$field => trim($r->input($field))]);
            }
        }

        return $r->validate([
            'applicant_name' => ($legacy ? 'nullable' : 'required').'|string|max:200',
            'department' => [$legacy ? 'nullable' : 'required', Rule::in(self::DEPARTMENTS)],
            'on' => 'required|date_format:Y-m-d|after_or_equal:0001-01-01|before_or_equal:9999-12-31',
            'subject' => 'required|string|max:2000', 'recipient' => 'required|string|max:1000',
        ]);
    }

    public function save(Request $r, ?Letter $letter = null)
    {
        if ($letter) {
            return $this->correct($r, $letter);
        }
        $data = $this->fields($r);
        $extra = $r->validate(['letter_type' => ['required', Rule::in(self::TYPES)], 'submission_key' => 'required|uuid', 'number' => 'prohibited', 'number_year' => 'prohibited', 'sequence' => 'prohibited']);
        $data['letter_type'] = $extra['letter_type'];
        $hash = hash('sha256', json_encode($data));
        $letter = DB::transaction(function () use ($r, $data, $extra, $hash) {
            // Lock the owner before checking idempotency, including concurrent first submits.
            User::whereKey($r->user()->id)->lockForUpdate()->firstOrFail();
            $existing = Letter::where('created_by', $r->user()->id)->where('submission_key', $extra['submission_key'])->first();
            if ($existing) {
                if ($existing->submission_hash !== $hash) {
                    throw ValidationException::withMessages(['action' => UiText::translate('Pengajuan ini sudah tersimpan dengan isian berbeda. Buka register sebelum mengajukan kembali.')]);
                }

                return $existing;
            }
            $year = (int) substr($data['on'], 0, 4);
            DB::table('letter_counters')->insertOrIgnore(['year' => $year, 'last_number' => 0]);
            $counter = DB::table('letter_counters')->where('year', $year)->lockForUpdate()->first();
            $sequence = $counter->last_number;
            do {
                $sequence++;
                $number = $data['letter_type'].'/'.$sequence.'/1300-A/'.sprintf('%04d', $year);
            } while (Letter::where('normalized_number', $number)->exists());
            DB::table('letter_counters')->where('year', $year)->update(['last_number' => $sequence]);
            $letter = Letter::create([...$data, 'number' => $number, 'normalized_number' => $number, 'number_year' => $year, 'sequence' => $sequence, 'automatic_number' => true, 'submission_key' => $extra['submission_key'], 'submission_hash' => $hash, 'created_by' => $r->user()->id]);
            $letter->events()->create(['actor_id' => $r->user()->id, 'action' => 'created', 'snapshot' => ['before' => null, 'after' => $letter->toArray()]]);
            AuditService::record($r->user(), 'letter.created', $letter);

            return $letter;
        }, 3);

        return redirect('/letters')->with('registered_letter', ['id' => $letter->id, 'number' => $letter->number])->with('success', UiText::translate('Register surat keluar tersimpan.').' '.$letter->number);
    }

    private function correct(Request $r, Letter $letter)
    {
        abort_unless($this->manages($r->user()), 403);
        $data = $this->fields($r, ! $letter->automatic_number);
        $extra = $r->validate(['revision' => 'required|integer', 'reason' => 'required|string|min:3|max:2000', 'number' => 'prohibited', 'letter_type' => 'prohibited', 'number_year' => 'prohibited', 'sequence' => 'prohibited']);
        DB::transaction(function () use ($r, $letter, $data, $extra) {
            $letter = Letter::lockForUpdate()->findOrFail($letter->id);
            $this->checkRevision($letter, $extra['revision']);
            if (substr($data['on'], 0, 4) !== $letter->on->format('Y')) {
                throw ValidationException::withMessages(['on' => UiText::translate('Tahun surat tidak dapat diubah. Batalkan lalu buat register baru.')]);
            }
            $before = $letter->toArray();
            $letter->update([...$data, 'revision' => $letter->revision + 1]);
            $letter->events()->create(['actor_id' => $r->user()->id, 'action' => 'corrected', 'reason' => $extra['reason'], 'snapshot' => ['before' => $before, 'after' => $letter->toArray()]]);
            AuditService::record($r->user(), 'letter.corrected', $letter);
        });

        return back()->with('success', UiText::translate('Koreksi surat tersimpan.'));
    }

    private function checkRevision(Letter $letter, int $revision): void
    {
        if ($letter->revision !== $revision) {
            throw ValidationException::withMessages(['action' => UiText::translate('Surat berubah. Muat versi terbaru sebelum melanjutkan.')]);
        }
        if ($letter->voided_at) {
            throw ValidationException::withMessages(['action' => UiText::translate('Surat sudah dibatalkan.')]);
        }
    }

    public function void(Request $r, Letter $letter)
    {
        abort_unless($this->manages($r->user()), 403);
        $data = $r->validate(['revision' => 'required|integer', 'reason' => 'required|string|min:3|max:2000']);
        DB::transaction(function () use ($r, $letter, $data) {
            $letter = Letter::lockForUpdate()->findOrFail($letter->id);
            $this->checkRevision($letter, $data['revision']);
            $letter->update(['voided_at' => now(), 'void_reason' => $data['reason'], 'revision' => $letter->revision + 1]);
            $letter->events()->create(['actor_id' => $r->user()->id, 'action' => 'voided', 'reason' => $data['reason'], 'snapshot' => $letter->toArray()]);
            AuditService::record($r->user(), 'letter.voided', $letter, ['reason' => $data['reason']]);
        });

        return back()->with('success', UiText::translate('Pembatalan surat tercatat.'));
    }
}
