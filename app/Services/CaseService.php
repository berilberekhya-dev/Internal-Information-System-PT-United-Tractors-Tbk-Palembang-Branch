<?php

namespace App\Services;

use App\Models\Asset;
use App\Models\CaseRecord;
use App\Models\GuestApplicant;
use App\Models\Team;
use App\Models\User;
use App\Support\Access;
use App\Support\UiText;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CaseService
{
    public function __construct(private AttachmentService $files, private EventService $events) {}

    private function fail(string $m): never
    {
        throw ValidationException::withMessages(['action' => $m]);
    }

    private function log(User|GuestApplicant $u, CaseRecord $c, string $action, ?string $note = null, array $data = []): void
    {
        $c->events()->create([...GuestApplicant::ownerColumns($u, 'actor_id'), 'action' => $action, 'note' => $note, 'data' => $data]);
        AuditService::record($u, 'case.'.$action, $c, $data);
    }

    public function create(User|GuestApplicant $u, array $data, array $photos): CaseRecord
    {
        return $this->files->transaction(function () use ($u, $data, $photos) {
            if ($u instanceof GuestApplicant) {
                GuestApplicant::whereKey($u->id)->lockForUpdate()->firstOrFail();
                $prior = CaseRecord::where('guest_submission_key', $data['submission_key'])->first();
                if ($prior) {
                    abort_unless(GuestApplicant::owns($u, $prior, 'reporter_id'), 409);

                    return $prior;
                }
            }
            if ($data['kind'] === 'finding' && ! $photos) {
                $this->fail(UiText::translate('Foto temuan wajib dilampirkan.'));
            }
            if (! empty($data['asset_id'])) {
                abort_unless($u instanceof User && Access::asset($u, Asset::findOrFail($data['asset_id'])), 403);
            }
            $team = $data['kind'] === 'it' ? Team::where('code', 'IT')->firstOrFail() : Team::findOrFail($data['team_id']);
            $c = CaseRecord::create([...collect($data)->only(['kind', 'title', 'description', 'location', 'asset_id'])->all(),
                'device_type' => $data['kind'] === 'it' ? ($data['device_type'] ?? null) : null,
                'device_type_other' => ($data['kind'] === 'it' && ($data['device_type'] ?? null) === 'other') ? ($data['device_type_other'] ?? null) : null,
                'team_id' => $team->id, ...GuestApplicant::ownerColumns($u, 'reporter_id'), 'guest_submission_key' => $u instanceof GuestApplicant ? $data['submission_key'] : null]);
            $this->files->save($u, 'case', $c->id, $photos);
            $this->log($u, $c, 'created', $data['description']);
            $this->events->notify($team->users()->pluck('users.id'), 'case.created:'.$c->id, 'Laporan baru untuk tim', $c->title, '/cases/'.$c->id);

            GuestNotices::add($c->guest_applicant_id, 'case.created:'.$c->id, 'Laporan diterima', '/public/requests/'.$c->kind.'/'.$c->id);

            return $c;
        });
    }

    public function assign(User $u, CaseRecord $c, int $picId): string
    {
        return DB::transaction(function () use ($u, $c, $picId) {
            Team::lockForUpdate()->findOrFail($c->team_id);
            $expectedTeam = $c->team_id;
            $c = CaseRecord::lockForUpdate()->findOrFail($c->id);
            if ($c->team_id !== $expectedTeam) {
                $this->fail(UiText::translate('Tim laporan berubah. Muat ulang sebelum menugaskan PIC.'));
            }
            abort_unless(Access::caseWork($u, $c), 403);
            if ($c->status !== 'open' || $c->stage === 'awaiting_verification') {
                $this->fail(UiText::translate('Kasus tidak dapat ditugaskan pada tahap ini.'));
            }
            if (! $c->team->users()->where('users.id', $picId)->where('active', true)->exists()) {
                $this->fail(UiText::translate('PIC harus anggota aktif tim tujuan.'));
            }
            if ($c->pic_id === $picId) {
                return 'unchanged';
            }
            $previous = $c->pic_id;
            $previousName = $c->pic?->name;
            $nextName = User::findOrFail($picId)->name;
            $action = $previous === null ? 'assigned' : 'pic_reassigned';
            $c->update(['pic_id' => $picId, 'stage' => 'in_progress']);
            $this->log($u, $c, $action, null, ['pic_id' => $picId, 'from_pic_id' => $previous, 'to_pic_id' => $picId, 'from_pic_name' => $previousName, 'to_pic_name' => $nextName]);
            $this->events->notify([$picId], 'case.assigned:'.$c->id.':'.$c->events()->count(), 'Tugas baru', $c->title, '/cases/'.$c->id);

            return $action;
        });
    }

    public function reassign(User $u, CaseRecord $c, int $teamId, string $reason): void
    {
        DB::transaction(function () use ($u, $c, $teamId, $reason) {
            $c = CaseRecord::lockForUpdate()->findOrFail($c->id);
            abort_unless(Access::caseWork($u, $c), 403);
            if ($c->status !== 'open' || $c->stage === 'awaiting_verification') {
                $this->fail(UiText::translate('Selesaikan proses verifikasi sebelum pengalihan.'));
            }
            $team = Team::findOrFail($teamId);
            $old = $c->team_id;
            $c->update(['team_id' => $teamId, 'pic_id' => null, 'stage' => 'assigned']);
            $this->log($u, $c, 'reassigned', $reason, ['from_team_id' => $old, 'to_team_id' => $teamId]);
            $this->events->notify($team->users()->pluck('users.id')->push($c->reporter_id), 'case.reassigned:'.$c->id.':'.$c->events()->count(), 'Laporan dialihkan', $c->title.' → '.$team->name, '/cases/'.$c->id);
        });
    }

    public function resolve(User $u, CaseRecord $c, string $result, array $photos): void
    {
        $this->files->transaction(function () use ($u, $c, $result, $photos) {
            $c = CaseRecord::lockForUpdate()->findOrFail($c->id);
            abort_unless(Access::caseWork($u, $c) && $c->pic_id === $u->id, 403);
            if ($c->status !== 'open' || $c->stage !== 'in_progress') {
                $this->fail(UiText::translate('Kasus belum berada pada tahap pengerjaan.'));
            }
            if ($c->kind !== 'it' && ! $photos) {
                $this->fail(UiText::translate('Bukti hasil pekerjaan wajib dilampirkan.'));
            }
            $c->update(['resolution' => $result, 'stage' => 'awaiting_verification']);
            $this->files->save($u, 'case', $c->id, $photos, 'resolution');
            $this->log($u, $c, 'resolved', $result);
            $this->events->notify([$c->reporter_id], 'case.resolved:'.$c->id.':'.$c->events()->count(), 'Hasil menunggu verifikasi', $c->title, '/cases/'.$c->id);
            GuestNotices::add($c->guest_applicant_id, 'case.resolved:'.$c->id.':'.$c->events()->count(), 'Hasil laporan menunggu verifikasi', '/public/requests/'.$c->kind.'/'.$c->id);
        });
    }

    public function verify(User|GuestApplicant $u, CaseRecord $c, bool $accepted, ?string $reason): void
    {
        DB::transaction(function () use ($u, $c, $accepted, $reason) {
            $c = CaseRecord::lockForUpdate()->findOrFail($c->id);
            abort_unless(GuestApplicant::owns($u, $c, 'reporter_id'), 403);
            if ($c->status !== 'open' || $c->stage !== 'awaiting_verification') {
                $this->fail(UiText::translate('Belum ada hasil yang perlu diverifikasi.'));
            }
            if (! $accepted && ! trim($reason ?? '')) {
                $this->fail(UiText::translate('Tulis alasan penolakan hasil.'));
            }
            $c->update(['status' => $accepted ? 'close' : 'open', 'stage' => $accepted ? 'closed' : 'in_progress', 'closed_at' => $accepted ? now() : null]);
            $this->log($u, $c, $accepted ? 'accepted' : 'rejected', $reason);
            $this->events->notify([$c->pic_id], 'case.verified:'.$c->id.':'.$c->events()->count(), $accepted ? 'Hasil diterima' : 'Hasil perlu dikerjakan kembali', $c->title, '/cases/'.$c->id);
        });
    }
}
