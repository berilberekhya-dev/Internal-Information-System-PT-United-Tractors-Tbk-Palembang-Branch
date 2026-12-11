<?php

namespace App\Services\St;

use App\Models\StPerson;
use App\Models\StRequest;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class Workflow
{
    public function __construct(private Notices $notices) {}

    public static function event(StRequest $st, string $kind, ?User $actor = null, ?string $note = null, ?string $reference = null, array $state = []): int
    {
        return DB::table('st_events')->insertGetId(['request_id' => $st->id, 'kind' => $kind, 'actor_id' => $actor?->id, 'actor_name' => $actor?->name,
            'note' => $note, 'external_reference' => $reference, 'created_at' => now(), 'state' => json_encode($state, JSON_THROW_ON_ERROR)]);
    }

    public function submit(StPerson $person, array $data): StRequest
    {
        try {
            return DB::transaction(function () use ($person, $data) {
                $owner = StPerson::where('active', true)->where('email', $person->email)->lockForUpdate()->findOrFail($person->id);
                $existing = StRequest::where('person_id', $owner->id)->where('submission_key', $data['submission_key'])->first();
                if ($existing) {
                    return $existing;
                }
                $route = Directory::route($owner);
                if (! hash_equals(self::fingerprint($route), $data['route_token'])) {
                    throw ValidationException::withMessages(['route_token' => 'Penugasan berubah. Muat ulang dan tinjau kembali rute persetujuan.']);
                }
                unset($data['route_token']);
                if (isset($data['previous_id'])) {
                    StRequest::where('person_id', $owner->id)->where('email', $owner->email)->where('approval', 'rejected')->findOrFail($data['previous_id']);
                }
                $st = StRequest::create([...$data, ...$owner->only(['branch', 'nrp', 'name', 'email', 'department', 'classification']),
                    'reference' => 'ST-'.now('Asia/Jakarta')->format('Ym').'-'.Str::ulid(), 'person_id' => $owner->id, 'submitted_at' => now()]);
                foreach ($route as $i => $assignment) {
                    $st->steps()->create([...$assignment, 'sequence' => $i + 1, 'status' => $i === 0 ? 'pending' : 'waiting', 'activated_at' => $i === 0 ? now() : null]);
                }
                $event = self::event($st, 'submitted', state: ['approval' => 'pending', 'active_role' => $route[0]['role']]);
                $this->notices->employee($st, $event, 'Pengajuan Surat Tugas diterima.');
                $this->notices->assign($st, $st->steps()->first());
                $this->notices->cashiers($st, 'submission');

                return $st;
            }, 3);
        } catch (ValidationException $e) {
            if (isset($e->errors()['route'])) {
                Directory::reportIssue($person);
            }
            throw $e;
        }
    }

    public static function fingerprint(array $route): string
    {
        return hash('sha256', json_encode($route, JSON_THROW_ON_ERROR));
    }

    public function decide(User $actor, int $id, int $stepId, string $decision, ?string $note, ?string $key = null): void
    {
        DB::transaction(function () use ($actor, $id, $stepId, $decision, $note, $key) {
            $st = StRequest::lockForUpdate()->findOrFail($id);
            $staff = Directory::staff($actor);
            $step = $st->steps()->whereKey($stepId)->where('user_id', $actor->id)->firstOrFail();
            abort_unless($staff && $staff->branch === $st->branch && $staff->duty === $step->role, 403);
            if ($key !== null && $step->decision_key === $key && $step->status === $decision) {
                return;   // the same submission again: it already counted, answer as if it had just been recorded
            }
            abort_unless($st->approval === 'pending' && $step->status === 'pending', 409, 'Tahap ini sudah diputuskan.');
            $step->update(['status' => $decision, 'note' => $note, 'decided_at' => now(), 'decider_id' => $actor->id, 'decider_name' => $actor->name, 'decision_key' => $key]);
            $this->notices->close($st, $stepId);
            $event = self::event($st, $decision, $actor, $note, state: ['step_id' => $step->id, 'role' => $step->role, 'from' => 'pending', 'to' => $decision]);
            if ($decision === 'rejected') {
                $st->steps()->where('status', 'waiting')->update(['status' => 'not_reached']);
                $st->update(['approval' => 'rejected', 'execution' => 'not_applicable']);
                $this->notices->employee($st, $event, 'Pengajuan Surat Tugas ditolak.', $note);

                return;
            }
            $next = $st->steps()->where('status', 'waiting')->first();
            if ($next) {
                $next->update(['status' => 'pending', 'activated_at' => now()]);
                self::event($st, 'stage_activated', state: ['step_id' => $next->id, 'role' => $next->role, 'from' => 'waiting', 'to' => 'pending']);
                $this->notices->assign($st, $next);
                $this->notices->employee($st, $event, 'Persetujuan diteruskan ke '.self::roleLabel($next->role).'.');

                return;
            }
            $st->update(['approval' => 'approved', 'approved_at' => now(), 'execution' => 'ready']);
            $this->notices->employee($st, $event, 'Pengajuan disetujui ADH dan siap diproses Cashier.');
            self::event($st, 'execution_ready', state: ['from' => 'not_ready', 'to' => 'ready']);
            $this->notices->cashiers($st, 'execution');
        }, 3);
    }

    public function checkpoint(User $actor, int $id, string $kind, ?string $reference, ?string $note): void
    {
        DB::transaction(function () use ($actor, $id, $kind, $reference, $note) {
            $st = StRequest::lockForUpdate()->findOrFail($id);
            $staff = Directory::staff($actor);
            abort_unless($staff && $staff->branch === $st->branch && $staff->duty === 'CASHIER', 403);
            abort_unless($st->approval === 'approved', 409, 'Persetujuan akhir ADH diperlukan.');
            if (DB::table('st_events')->where('request_id', $id)->where('kind', $kind)->exists()) {
                return;
            }
            $processing = $kind === 'processed';
            abort_unless($st->execution === ($processing ? 'ready' : 'awaiting_cashout'), 409, 'Konfirmasikan pemrosesan ST terlebih dahulu.');
            $st->update(['execution' => $processing ? 'awaiting_cashout' : 'completed']);
            $event = self::event($st, $kind, $actor, $note, $reference, ['from' => $processing ? 'ready' : 'awaiting_cashout', 'to' => $st->execution]);
            $this->notices->employee($st, $event, $processing ? 'ST telah diproses di aplikasi internal.' : 'Pemrosesan ST selesai. Cashier telah mengonfirmasi kas keluar.');
            if (! $processing) {
                $this->notices->close($st);
            }
        }, 3);
    }

    public static function roleLabel(string $role): string
    {
        return $role === 'SUPERVISOR' ? 'SPV' : $role;
    }
}
