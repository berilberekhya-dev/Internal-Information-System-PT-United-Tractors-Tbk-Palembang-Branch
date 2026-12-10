<?php

namespace App\Services;

use App\Models\GuestApplicant;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Support\InspectionCatalog as Catalog;
use App\Support\UiText;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VehicleService
{
    public function __construct(private AttachmentService $files, private EventService $events) {}

    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['action' => $message]);
    }

    private function inspection(Vehicle $v, array $data): array
    {
        if (isset($data['inspection_day']) && $data['inspection_day'] !== Catalog::day()) {
            $this->fail(UiText::translate('Tanggal pemeriksaan berubah. Buka kembali draft dan lakukan pemeriksaan baru.'));
        }
        $kind = Catalog::kind($v);
        if (($data['inspection_kind'] ?? null) !== $kind) {
            $this->fail(UiText::translate('Pemeriksaan berubah. Muat ulang formulir sebelum mengajukan.'));
        }
        validator($data, ['inspection_metadata' => 'required|array', 'inspection_metadata.odometer' => 'required|integer|min:0|max:9999999', 'inspection_metadata.last_service_odometer' => 'nullable|integer|min:0|lte:inspection_metadata.odometer', 'inspection_metadata.notes' => 'nullable|string|max:2000'])->validate();
        $answers = [];
        foreach (Catalog::fields($kind, $v) as $field) {
            $value = $data['answers'][$field['key']] ?? null;
            if (! in_array($value, ['ok', 'issue', 'na'], true) || ($value === 'na' && ! $field['optional'])) {
                $this->fail(UiText::translate('Lengkapi pemeriksaan ').$field['label'].'.');
            }
            $answers[$field['key']] = $value;
        }
        $fitness = $data['fitness'] ?? [];
        foreach (['no_drowsy_medication', 'no_concentration_issue', 'healthy', 'driver_ready'] as $key) {
            if (! array_key_exists($key, $fitness)) {
                $this->fail(UiText::translate('Lengkapi checklist kebugaran.'));
            }
            $fitness[$key] = filter_var($fitness[$key], FILTER_VALIDATE_BOOLEAN);
        }
        if (! in_array($fitness['rest'] ?? '', ['gt6', '5to6', 'lt5'], true)) {
            $this->fail(UiText::translate('Isi waktu istirahat.'));
        }
        $fit = $fitness['no_drowsy_medication'] && $fitness['no_concentration_issue'] && $fitness['healthy'] && $fitness['driver_ready'] && $fitness['rest'] !== 'lt5';
        if ($fitness['rest'] === '5to6') {
            $fit = $fit && filter_var($fitness['counselling_confirmed'] ?? false, FILTER_VALIDATE_BOOLEAN);
        }
        foreach (['unit', 'fitness', 'risk'] as $key) {
            if (! filter_var($data['consent'][$key] ?? false, FILTER_VALIDATE_BOOLEAN)) {
                $this->fail(UiText::translate('Setujui seluruh pernyataan sebelum mengajukan.'));
            }
        }

        return [$kind, $answers, $fitness, $fit && $data['conclusion'] === 'fit' && ! in_array('issue', $answers, true)];
    }

    public function submit(User|GuestApplicant $u, array $data, array $photos): VehicleRequest
    {
        return $this->files->transaction(function () use ($u, $data, $photos) {
            $v = Vehicle::lockForUpdate()->findOrFail($data['vehicle_id']);
            $v->ensureInPortal();
            $prior = VehicleRequest::where('submission_key', $data['submission_key'])->first();
            if ($prior) {
                abort_unless(GuestApplicant::owns($u, $prior, 'user_id'), 403);

                return $prior;
            }
            if (! $v->active) {
                $this->fail(UiText::translate('Kendaraan tidak aktif.'));
            }
            if ((int) $data['snapshot_version'] !== $v->version) {
                $this->fail(UiText::translate('Status kendaraan telah berubah. Muat ulang pemeriksaan.'));
            }
            [$kind,$answers,$fitness,$safe] = $this->inspection($v, $data);
            if (! $photos) {
                $this->fail(UiText::translate('Foto kondisi kendaraan wajib dilampirkan.'));
            }
            $r = VehicleRequest::create(['vehicle_id' => $v->id, ...GuestApplicant::ownerColumns($u, 'user_id'), 'submission_key' => $data['submission_key'], 'purpose' => $data['purpose'],
                'inspection_kind' => $kind, 'inspection_on' => Catalog::day(), 'snapshot_version' => $v->version, 'inspection_metadata' => collect($data['inspection_metadata'])->only(['odometer', 'last_service_odometer', 'notes'])->all(), 'answers' => $answers, 'fitness' => $fitness, 'conclusion' => $data['conclusion'],
                'consent' => [...Catalog::consent($data['consent_locale'] ?? ($u instanceof User ? ($u->locale ?? 'id') : 'id')), 'identity' => ['name' => $u->name, 'employee_id' => $u->employee_id, 'role' => $u instanceof User ? $u->role_code : 'guest', 'department' => $u instanceof User ? $u->department : null],
                    'accepted_at' => now()->toIso8601String(), 'checks' => $data['consent']], 'status' => $safe ? 'pending' : 'held']);
            $this->files->save($u, 'vehicle_request', $r->id, $photos);
            AuditService::record($u, 'vehicle.submitted', $r, ['kind' => $kind, 'status' => $r->status]);
            if (! $safe) {
                $v->update(['condition' => 'problem', 'version' => $v->version + 1]);
                $ga = Team::where('code', 'GA')->first();
                $recipients = $ga?->users()->pluck('users.id') ?? collect();
                $this->events->notify($recipients->push($r->user_id, $v->approver_id), 'vehicle.held:'.$r->id, 'Pemeriksaan perlu ditindaklanjuti', $v->plate.' · pengajuan ditahan', '/vehicle-requests/'.$r->id);
            } else {
                $this->events->notify([$v->approver_id, $v->backup_approver_id], 'vehicle.submitted:'.$r->id, 'Pengajuan kendaraan baru', $u->name.' · '.$v->plate, '/vehicle-requests/'.$r->id);
            }

            GuestNotices::add($r->guest_applicant_id, 'vehicle.submitted:'.$r->id, 'Pengajuan kendaraan diterima', '/public/requests/vehicle/'.$r->id);

            return $r->fresh();
        });
    }

    private function authorize(User $actor, Vehicle $v, VehicleRequest $r): void
    {
        if ($v->gate_position === 'outside' && ($v->current_borrower_id !== $r->user_id || $v->guest_borrower_id !== $r->guest_applicant_id)) {
            $this->fail('Kendaraan masih di luar pos. Catat masuk sebelum mengalihkan peminjam.');
        }
        if (! $r->guest_applicant_id && ! $r->user?->active) {
            $this->fail('Akun peminjam tidak aktif.');
        }
        $old = $v->current_borrower_id;
        $oldGuest = $v->guest_borrower_id;
        $r->update(['status' => 'approved', 'decided_by' => $actor->id, 'decided_at' => now(), 'decision_reason' => null]);
        $v->update(['current_borrower_id' => $r->user_id, 'guest_borrower_id' => $r->guest_applicant_id, 'current_request_id' => $r->id, 'version' => $v->version + 1, 'condition' => 'normal',
            'valid_p2h_on' => $r->inspection_kind === 'full' ? Catalog::day() : $v->valid_p2h_on]);
        AuditService::record($actor, 'vehicle.approved', $r, ['automatic' => false, 'previous_borrower_id' => $old, 'previous_guest_borrower_id' => $oldGuest, 'guest_borrower_id' => $r->guest_applicant_id, 'borrower_id' => $r->user_id, 'vehicle_version' => $v->version]);
        VehicleRequest::where('vehicle_id', $v->id)->where('status', 'pending')->where('id', '!=', $r->id)->where('snapshot_version', '<', $v->version)->update(['status' => 'stale']);
        $security = User::where('active', true)->get()->filter(fn ($u) => $u->hasCapability('view_security'))->pluck('id');
        $this->events->notify($security->push($r->user_id), 'vehicle.approved:'.$r->id, 'Kendaraan diizinkan', $v->plate.' · '.$r->borrowerIdentity()?->name, '/vehicle-requests/'.$r->id);
        GuestNotices::add($r->guest_applicant_id, 'vehicle.approved:'.$r->id.':'.$v->version, 'Pengajuan kendaraan disetujui', '/public/requests/vehicle/'.$r->id);
    }

    public function decide(User $u, VehicleRequest $request, bool $approved, ?string $reason): VehicleRequest
    {
        $result = DB::transaction(function () use ($u, $request, $approved, $reason) {
            $v = Vehicle::lockForUpdate()->findOrFail($request->vehicle_id);
            $v->ensureInPortal();
            $r = VehicleRequest::lockForUpdate()->findOrFail($request->id);
            abort_unless(in_array($u->id, [$v->approver_id, $v->backup_approver_id], true), 403);
            if ($r->status === ($approved ? 'approved' : 'rejected')) {
                return $r;
            }
            if ($r->status !== 'pending') {
                return UiText::translate('Pengajuan tidak lagi menunggu keputusan.');
            }
            if ($approved && (! $v->active || $r->inspection_on->format('Y-m-d') !== Catalog::day() || $r->snapshot_version !== $v->version)) {
                $r->update(['status' => 'stale']);
                AuditService::record($u, 'vehicle.stale', $r);

                return UiText::translate('Hari atau kondisi kendaraan berubah. Peminjam perlu memperbarui pemeriksaan.');
            }
            if ($approved) {
                $this->authorize($u, $v, $r);
            } else {
                $r->update(['status' => 'rejected', 'decided_by' => $u->id, 'decided_at' => now(), 'decision_reason' => $reason]);
                AuditService::record($u, 'vehicle.rejected', $r, ['reason' => $reason]);
                $this->events->notify([$r->user_id], 'vehicle.rejected:'.$r->id, 'Pengajuan ditolak', $v->plate.' · '.$reason, '/vehicle-requests/'.$r->id);
                GuestNotices::add($r->guest_applicant_id, 'vehicle.rejected:'.$r->id, 'Pengajuan kendaraan ditolak', '/public/requests/vehicle/'.$r->id);
            }

            return $r->fresh();
        }, 3);
        if (is_string($result)) {
            $this->fail($result);
        }

        return $result;
    }

    public function refresh(User|GuestApplicant $u, VehicleRequest $request, array $data, array $photos): VehicleRequest
    {
        return $this->files->transaction(function () use ($u, $request, $data, $photos) {
            $v = Vehicle::lockForUpdate()->findOrFail($request->vehicle_id);
            $v->ensureInPortal();
            $r = VehicleRequest::lockForUpdate()->findOrFail($request->id);
            abort_unless(GuestApplicant::owns($u, $r, 'user_id'), 403);
            if (! in_array($r->status, ['pending', 'stale', 'held'], true)) {
                $this->fail(UiText::translate('Pengajuan ini tidak dapat diperbarui.'));
            }
            if ((int) $data['snapshot_version'] !== $v->version) {
                $this->fail(UiText::translate('Status berubah, muat ulang formulir.'));
            }
            if (! $v->active) {
                $this->fail(UiText::translate('Kendaraan tidak aktif.'));
            }
            [$kind,$answers,$fitness,$safe] = $this->inspection($v, $data);
            if (! $photos) {
                $this->fail(UiText::translate('Lampirkan foto kondisi terbaru.'));
            }
            $r->revisions()->create(['snapshot' => [...$r->toArray(), 'attachment_ids' => $r->attachments()->pluck('id')->all()]]);
            $r->update(['purpose' => $data['purpose'], 'inspection_kind' => $kind, 'inspection_on' => Catalog::day(), 'snapshot_version' => $v->version, 'inspection_metadata' => collect($data['inspection_metadata'])->only(['odometer', 'last_service_odometer', 'notes'])->all(), 'answers' => $answers, 'fitness' => $fitness, 'conclusion' => $data['conclusion'],
                'consent' => [...Catalog::consent($data['consent_locale'] ?? ($u instanceof User ? ($u->locale ?? 'id') : 'id')), 'identity' => ['name' => $u->name, 'employee_id' => $u->employee_id, 'role' => $u instanceof User ? $u->role_code : 'guest', 'department' => $u instanceof User ? $u->department : null],
                    'accepted_at' => now()->toIso8601String(), 'checks' => $data['consent']], 'status' => $safe ? 'pending' : 'held', 'decision_reason' => null, 'decided_by' => null, 'decided_at' => null]);
            $this->files->save($u, 'vehicle_request', $r->id, $photos, 'revision-'.$r->revisions()->count());
            AuditService::record($u, 'vehicle.refreshed', $r);
            if (! $safe) {
                $v->update(['condition' => 'problem', 'version' => $v->version + 1]);
                $this->events->notify([$v->approver_id], 'vehicle.refresh-held:'.$r->id.':'.$r->revisions()->count(), 'Pemeriksaan masih ditahan', $v->plate, '/vehicle-requests/'.$r->id);
            } else {
                $this->events->notify([$v->approver_id, $v->backup_approver_id], 'vehicle.refreshed:'.$r->id.':'.$r->revisions()->count(), 'Pemeriksaan diperbarui', $v->plate, '/vehicle-requests/'.$r->id);
            }

            return $r->fresh();
        });
    }

    public function cancel(User|GuestApplicant $u, VehicleRequest $r): void
    {
        DB::transaction(function () use ($u, $r) {
            $r = VehicleRequest::lockForUpdate()->findOrFail($r->id);
            abort_unless(GuestApplicant::owns($u, $r, 'user_id'), 403);
            if (! in_array($r->status, ['pending', 'stale', 'held'], true)) {
                $this->fail(UiText::translate('Hanya pengajuan tanpa keputusan yang dapat dibatalkan.'));
            }
            $r->update(['status' => 'cancelled']);
            AuditService::record($u, 'vehicle.cancelled', $r);
        });
    }
}
