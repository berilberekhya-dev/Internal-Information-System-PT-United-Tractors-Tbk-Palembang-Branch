<?php

namespace App\Services;

use App\Models\GateDevice;
use App\Models\GateEvent;
use App\Models\GateGuard;
use App\Models\GateShift;
use App\Models\GateToken;
use App\Models\GuestApplicant;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Support\InspectionCatalog;
use App\Support\UiText;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class GateService
{
    private function fail(string $message): never
    {
        throw ValidationException::withMessages(['action' => UiText::translate($message)]);
    }

    public function transport(Request $r): void
    {
        abort_unless($r->secure() || (app()->environment(['local', 'testing']) && config('portal.demo')), 403, 'Pos operasional memerlukan HTTPS tepercaya.');
    }

    public function device(Request $r, bool $lock = false): GateDevice
    {
        $this->transport($r);
        $hash = hash('sha256', (string) ($r->cookie('ut_gate_device') ?? $r->session()->get('gate_device_token', '')));
        $q = GateDevice::where('token_hash', $hash)->whereNull('revoked_at')->whereNotNull('paired_at');
        $d = ($lock ? $q->lockForUpdate() : $q)->first();
        abort_unless($d, 403, 'Perangkat pos belum terdaftar atau telah dicabut.');

        return $d;
    }

    public function shift(Request $r, bool $lock = false): array
    {
        $d = $this->device($r);
        $q = GateShift::where('gate_device_id', $d->id)->where('token_hash', hash('sha256', (string) ($r->cookie('ut_gate_shift') ?? $r->session()->get('gate_shift_token', ''))))->whereNull('ended_at');
        $s = $q->first();
        if ($lock && $s) {
            $guard = GateGuard::lockForUpdate()->find($s->gate_guard_id);
            $d = $this->device($r, true);
            $s = $q->lockForUpdate()->first();
        }
        abort_unless($s && $s->expires_at->isFuture() && $s->last_action_at->gt(now()->subMinutes(15)) && GateGuard::whereKey($s->gate_guard_id)->where('active', true)->exists(), 423, 'Pos terkunci. Masukkan PIN untuk memulai shift.');

        return [$d, $s];
    }

    public function startShift(Request $r, int $guardId, string $pin): void
    {
        $d = $this->device($r);
        $key = 'gate-pin:'.$d->id;
        abort_if(RateLimiter::tooManyAttempts($key, 5), 429, 'Terlalu banyak percobaan. Coba kembali setelah 15 menit.');
        $g = GateGuard::whereKey($guardId)->where('active', true)->first();
        if (! $g || ! Hash::check($pin, $g->pin_hash)) {
            RateLimiter::hit($key, 900);
            $this->fail('Identitas atau PIN petugas tidak sesuai.');
        }
        $token = Str::random(64);
        DB::transaction(function () use ($d, $g, $token, $pin) {
            $g = GateGuard::lockForUpdate()->findOrFail($g->id);
            abort_unless($g->active, 403);
            abort_unless(Hash::check($pin, $g->pin_hash), 422, 'PIN petugas telah berubah.');
            $d = GateDevice::lockForUpdate()->findOrFail($d->id);
            abort_if($d->revoked_at, 403);
            GateShift::where('gate_device_id', $d->id)->whereNull('ended_at')->update(['ended_at' => now()]);
            $s = GateShift::create(['gate_device_id' => $d->id, 'gate_guard_id' => $g->id, 'token_hash' => hash('sha256', $token), 'expires_at' => now()->addHours(12), 'last_action_at' => now()]);
            GateEvent::create(['gate_device_id' => $d->id, 'gate_guard_id' => $g->id, 'action' => 'shift_started', 'result' => 'accepted', 'snapshot' => ['shift_id' => $s->id, 'guard' => $g->name, 'device' => $d->name]]);
        });
        RateLimiter::clear($key);
        $r->session()->regenerate();
        $r->session()->put('gate_shift_token', $token);
        Cookie::queue(cookie('ut_gate_shift', $token, 720, '/gate', null, $r->secure(), true, false, 'strict'));
    }

    public function permit(Vehicle $v, VehicleRequest $r, bool $departure = true): void
    {
        if ($v->kind !== 'shared' || ! $v->portal_enabled || ! $v->active) {
            $this->fail('Kendaraan tidak tersedia dalam layanan portal.');
        }
        if ($v->condition !== 'normal' || $r->conclusion !== 'fit') {
            $this->fail('Kendaraan tidak layak untuk keluar.');
        }
        if ($r->status !== 'approved' || $r->permit_revoked_at || $v->current_request_id !== $r->id || $v->current_borrower_id !== $r->user_id || $v->guest_borrower_id !== $r->guest_applicant_id) {
            $this->fail('Izin sudah berubah atau tidak berlaku.');
        }
        if ($r->inspection_on->format('Y-m-d') !== InspectionCatalog::day() || $v->valid_p2h_on?->format('Y-m-d') !== InspectionCatalog::day()) {
            $this->fail('Pemeriksaan dan izin untuk hari WIB ini diperlukan.');
        }
        $borrower = User::whereKey($r->user_id)->where('active', true)->where('must_change_password', false);
        if (! $r->guest_applicant_id && ! (DB::transactionLevel() > 0 ? $borrower->lockForUpdate()->first() : $borrower->first())) {
            $this->fail('Akun peminjam tidak dapat digunakan.');
        }
        if ($departure && $v->gate_position !== 'inside') {
            $this->fail($v->gate_position === 'outside' ? 'Kendaraan masih tercatat di luar pos.' : 'Posisi awal kendaraan belum dikonfirmasi.');
        }
    }

    public function issue(User|GuestApplicant $u, VehicleRequest $request): array
    {
        return DB::transaction(function () use ($u, $request) {
            $v = Vehicle::lockForUpdate()->findOrFail($request->vehicle_id);
            $r = VehicleRequest::lockForUpdate()->findOrFail($request->id);
            abort_unless(GuestApplicant::owns($u, $r, 'user_id'), 403);
            $this->permit($v, $r);
            GateToken::where('vehicle_request_id', $r->id)->whereNull('consumed_at')->where('expires_at', '>', now())->update(['expires_at' => now(), 'superseded_at' => now()]);
            $code = strtoupper(bin2hex(random_bytes(5)));
            $t = GateToken::create(['vehicle_request_id' => $r->id, ...GuestApplicant::ownerColumns($u, 'user_id'), 'code_hash' => hash('sha256', $code), 'vehicle_version' => $v->version, 'gate_version' => $v->gate_version, 'expires_at' => now()->addSeconds(config('portal.gate_proof_seconds'))]);

            return ['code' => $code, 'expires_at' => $t->expires_at->toIso8601String(), 'plate' => $v->plate, 'borrower' => $u->name, 'request_id' => $r->id];
        });
    }

    private function token(string $code, bool $lock = false): GateToken
    {
        $q = GateToken::where('code_hash', hash('sha256', strtoupper(trim($code))));
        $t = ($lock ? $q->lockForUpdate() : $q)->first();
        // Four reasons instead of one sentence (DEC-079): the officer is allowed to know why a code fails, the driver only sees that it did.
        match (true) {
            ! $t => $this->fail('Kode tidak dikenal.'),
            (bool) $t->consumed_at => $this->fail('Kode sudah dipakai.'),
            (bool) $t->superseded_at => $this->fail('Kode sudah diganti kode baru.'),
            ! $t->expires_at->isFuture() => $this->fail('Kode lewat '.intdiv(config('portal.gate_proof_seconds'), 60).' menit.'),
            default => null,
        };

        return $t;
    }

    private function checkToken(GateToken $t, Vehicle $v, VehicleRequest $r): void
    {
        $this->permit($v, $r);
        if ($v->version !== $t->vehicle_version || $v->gate_version !== $t->gate_version || $t->user_id !== $r->user_id || $t->guest_applicant_id !== $r->guest_applicant_id) {
            $this->fail('Kondisi atau izin berubah. Minta kode pemeriksaan baru.');
        }
    }

    private function snapshot(Vehicle $v, ?VehicleRequest $r = null): array
    {
        return ['plate' => $v->plate, 'vehicle' => $v->name, 'borrower' => $r?->borrowerIdentity()?->name, 'borrower_id' => $r?->user_id, 'guest_borrower_id' => $r?->guest_applicant_id, 'employee_id' => $r?->borrowerIdentity()?->employee_id, 'approver' => $r?->decider?->name, 'decided_at' => $r?->decided_at?->toIso8601String(), 'position' => $v->gate_position, 'version' => $v->gate_version];
    }

    public function inspect(Request $http, string $code): array
    {
        [$d,$s] = $this->shift($http);
        try {
            $t = $this->token($code);
            $r = VehicleRequest::findOrFail($t->vehicle_request_id);
            $v = $r->vehicle;
            $this->checkToken($t, $v, $r);
            GateEvent::create(['vehicle_id' => $v->id, 'vehicle_request_id' => $r->id, 'gate_device_id' => $d->id, 'gate_guard_id' => $s->gate_guard_id, 'action' => 'inspection', 'result' => 'verified', 'snapshot' => $this->snapshot($v, $r)]);
            $s->update(['last_action_at' => now()]);

            return [...$this->snapshot($v, $r), 'vehicle_id' => $v->id, 'request_id' => $r->id, 'expires_at' => $t->expires_at->toIso8601String(), 'checked_at' => now()->toIso8601String()];
        } catch (ValidationException $e) {
            $token = GateToken::where('code_hash', hash('sha256', strtoupper(trim($code))))->first();
            $request = $token ? VehicleRequest::find($token->vehicle_request_id) : null;
            $vehicle = $request?->vehicle;
            GateEvent::create(['gate_device_id' => $d->id, 'gate_guard_id' => $s->gate_guard_id, 'vehicle_id' => $vehicle?->id, 'vehicle_request_id' => $request?->id, 'action' => 'inspection', 'result' => 'denied', 'reason' => collect($e->errors())->flatten()->first(), 'snapshot' => $vehicle ? $this->snapshot($vehicle, $request) : []]);
            throw $e;
        }
    }

    public function crossing(Request $http, array $data): GateEvent
    {
        try {
            return DB::transaction(function () use ($http, $data) {
                [$d,$s] = $this->shift($http, true);
                // Vehicle is always locked before token/request, matching approval/issuance lock order.
                $v = Vehicle::lockForUpdate()->findOrFail($data['vehicle_id']);
                $old = GateEvent::where('submission_key', $data['submission_key'])->first();
                if ($old) {
                    abort_unless($old->gate_device_id === $d->id && $old->gate_guard_id === $s->gate_guard_id && $old->vehicle_id === $v->id && $old->action === $data['action'], 409);

                    return $old;
                }
                if ($v->kind !== 'shared' || ! $v->portal_enabled) {
                    $this->fail('Kendaraan di luar layanan portal.');
                }
                if ($v->gate_version !== (int) $data['version']) {
                    $this->fail('Posisi berubah. Periksa ulang kendaraan.');
                }
                $r = $v->current_request_id ? VehicleRequest::lockForUpdate()->find($v->current_request_id) : null;
                if (in_array($data['action'], ['exit', 'deny_exit'], true)) {
                    $t = $this->token($data['code'] ?? '', true);
                    if (! $r || $t->vehicle_request_id !== $r->id) {
                        $this->fail('Kode tidak sesuai kendaraan.');
                    }
                    $this->checkToken($t, $v, $r);
                    if ($data['action'] === 'deny_exit') {
                        $reason = $data['denial'] === 'identity' ? 'Kartu pegawai atau NRP tidak sesuai.' : 'Plat kendaraan fisik tidak sesuai.';
                        $t->update(['consumed_at' => now()]);
                        $s->update(['last_action_at' => now()]);

                        return GateEvent::create(['vehicle_id' => $v->id, 'vehicle_request_id' => $r->id, 'gate_device_id' => $d->id,
                            'gate_guard_id' => $s->gate_guard_id, 'submission_key' => $data['submission_key'], 'action' => 'deny_exit',
                            'result' => 'denied', 'reason' => $reason, 'snapshot' => $this->snapshot($v, $r)]);
                    }
                    if (! filter_var($data['identity_confirmed'] ?? false, FILTER_VALIDATE_BOOLEAN) || ! filter_var($data['plate_confirmed'] ?? false, FILTER_VALIDATE_BOOLEAN)) {
                        $this->fail('Cocokkan plat dan identitas pengemudi terlebih dahulu.');
                    }
                    $t->update(['consumed_at' => now()]);
                    $position = 'outside';
                } else {
                    if ($v->gate_position !== 'outside') {
                        $this->fail('Kendaraan tidak tercatat di luar.');
                    } $position = 'inside';
                }
                $snapshot = $this->snapshot($v, $r);
                $v->update(['gate_position' => $position, 'gate_version' => $v->gate_version + 1]);
                $event = GateEvent::create(['vehicle_id' => $v->id, 'vehicle_request_id' => $r?->id, 'gate_device_id' => $d->id, 'gate_guard_id' => $s->gate_guard_id, 'submission_key' => $data['submission_key'], 'action' => $data['action'], 'result' => 'accepted', 'snapshot' => [...$snapshot, 'guard' => $s->officer->name, 'device' => $d->name, 'to_position' => $position]]);
                $s->update(['last_action_at' => now()]);

                return $event;
            }, 3);
        } catch (ValidationException $e) {
            [$d,$s] = $this->shift($http);
            $vehicle = Vehicle::findOrFail($data['vehicle_id']);
            $request = $vehicle->currentRequest;
            GateEvent::create(['gate_device_id' => $d->id, 'gate_guard_id' => $s->gate_guard_id, 'vehicle_id' => $vehicle->id, 'vehicle_request_id' => $request?->id, 'action' => $data['action'], 'result' => 'denied', 'reason' => collect($e->errors())->flatten()->first(), 'snapshot' => $this->snapshot($vehicle, $request)]);
            throw $e;
        }
    }

    public function revoke(User|GuestApplicant $u, VehicleRequest $request, string $reason): void
    {
        DB::transaction(function () use ($u, $request, $reason) {
            $v = Vehicle::lockForUpdate()->findOrFail($request->vehicle_id);
            $v->ensureInPortal();
            $r = VehicleRequest::lockForUpdate()->findOrFail($request->id);
            abort_unless(($u instanceof User && in_array($u->id, [$v->approver_id, $v->backup_approver_id], true)) || (GuestApplicant::owns($u, $r, 'user_id') && $v->gate_position === 'inside'), 403);
            if ($v->current_request_id !== $r->id) {
                $this->fail('Izin sudah berubah atau tidak berlaku.');
            }
            if ($r->permit_revoked_at) {
                return;
            }
            if ($r->status !== 'approved') {
                $this->fail('Pengajuan belum disetujui.');
            }
            $r->update(['permit_revoked_at' => now(), 'permit_revoked_by' => $u instanceof User ? $u->id : null, 'permit_revocation_reason' => $reason]);
            $v->increment('version');
            AuditService::record($u, 'vehicle.permit_revoked', $r, ['reason' => $reason]);
            app(EventService::class)->notify([$r->user_id, $v->approver_id, $v->backup_approver_id], 'vehicle.revoked:'.$r->id, 'Izin keluar dicabut', $v->plate.' · '.$reason, '/vehicle-requests/'.$r->id);
            GuestNotices::add($r->guest_applicant_id, 'vehicle.revoked:'.$r->id, 'Izin kendaraan dicabut', '/public/requests/vehicle/'.$r->id);
        });
    }
}
