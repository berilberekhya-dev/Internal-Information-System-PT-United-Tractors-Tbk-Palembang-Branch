<?php

namespace App\Http\Controllers;

use App\Models\GateDevice;
use App\Models\GateEvent;
use App\Models\GateGuard;
use App\Models\GateShift;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Services\AuditService;
use App\Services\GateService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Symfony\Component\HttpKernel\Exception\HttpException;

class GateController extends Controller
{
    public function page(Request $r, GateService $s)
    {
        $s->transport($r);

        return Inertia::render('Gate', ['simulation' => ! $r->secure()]);
    }

    public function state(Request $r, GateService $s)
    {
        $s->transport($r);
        try {
            $d = $s->device($r);
        } catch (HttpException $e) {
            return response()->json(['paired' => false, 'locked' => true]);
        }
        try {
            [, $shift] = $s->shift($r);
        } catch (HttpException $e) {
            return response()->json(['paired' => true, 'device' => $d->name, 'locked' => true, 'guards' => GateGuard::where('active', true)->get(['id', 'name'])]);
        }

        return response()->json(['paired' => true, 'locked' => false, 'device' => $d->name, 'guard' => $shift->officer->name, 'expires_at' => $shift->expires_at->toIso8601String(),
            'vehicles' => Vehicle::where('kind', 'shared')->where('portal_enabled', true)->orderBy('plate')->get(['id', 'plate', 'name', 'gate_position', 'gate_version']),
            'events' => GateEvent::where('gate_device_id', $d->id)->where('gate_guard_id', $shift->gate_guard_id)->latest('id')->limit(15)->get(['id', 'action', 'result', 'reason', 'snapshot', 'created_at'])]);
    }

    public function pair(Request $r, GateService $s)
    {
        $s->transport($r);
        $d = $r->validate(['code' => 'required|string|max:80']);
        $token = Str::random(64);
        DB::transaction(function () use ($d, $token) {
            $device = GateDevice::where('activation_hash', hash('sha256', strtoupper(trim($d['code']))))->lockForUpdate()->first();
            abort_unless($device && ! $device->revoked_at && ! $device->paired_at && $device->activation_expires_at->isFuture(), 422, 'Kode aktivasi tidak berlaku.');
            $device->update(['activation_hash' => null, 'token_hash' => hash('sha256', $token), 'paired_at' => now()]);
            GateEvent::create(['gate_device_id' => $device->id, 'action' => 'device_paired', 'result' => 'accepted', 'snapshot' => ['device' => $device->name]]);
        });
        $r->session()->regenerate();
        $r->session()->put('gate_device_token', $token);
        $r->session()->forget('gate_shift_token');
        Cookie::queue(cookie('ut_gate_device', $token, 525600, '/gate', null, $r->secure(), true, false, 'strict'));

        return response()->json(['ok' => true]);
    }

    public function shift(Request $r, GateService $s)
    {
        $d = $r->validate(['guard_id' => 'required|integer', 'pin' => 'required|digits:6']);
        $s->startShift($r, $d['guard_id'], $d['pin']);

        return response()->json(['ok' => true]);
    }

    public function lock(Request $r, GateService $s)
    {
        $d = $s->device($r);
        GateShift::where('gate_device_id', $d->id)->where('token_hash', hash('sha256', (string) ($r->cookie('ut_gate_shift') ?? $r->session()->get('gate_shift_token', ''))))->whereNull('ended_at')->update(['ended_at' => now()]);
        $r->session()->forget('gate_shift_token');
        Cookie::queue(Cookie::forget('ut_gate_shift', '/gate'));

        return response()->json(['ok' => true]);
    }

    public function inspect(Request $r, GateService $s)
    {
        $d = $r->validate(['code' => 'required|string|max:80']);

        return response()->json($s->inspect($r, $d['code']));
    }

    public function crossing(Request $r, GateService $s)
    {
        $d = $r->validate(['vehicle_id' => 'required|integer|exists:vehicles,id', 'version' => 'required|integer|min:0', 'submission_key' => 'required|uuid', 'action' => 'required|in:exit,entry,deny_exit', 'denial' => 'required_if:action,deny_exit|nullable|in:identity,plate', 'code' => 'required_if:action,exit,deny_exit|nullable|string|max:80', 'identity_confirmed' => 'required_if:action,exit|boolean', 'plate_confirmed' => 'required_if:action,exit|boolean']);

        return response()->json(['event' => $s->crossing($r, $d)]);
    }

    public function issue(Request $r, VehicleRequest $vehicleRequest, GateService $s)
    {
        return response()->json($s->issue($r->user(), $vehicleRequest));
    }

    public function revoke(Request $r, VehicleRequest $vehicleRequest, GateService $s)
    {
        $d = $r->validate(['reason' => 'required|string|min:3|max:2000']);
        $s->revoke($r->user(), $vehicleRequest, $d['reason']);

        return back()->with('success', 'Izin keluar dicabut. Histori approval tetap tersimpan.');
    }

    private function admin(Request $r): void
    {
        abort_unless($r->user()->role_code === 'SUPERADMIN', 403);
    }

    public function management(Request $r)
    {
        $this->admin($r);

        return Inertia::render('GateAdmin', ['devices' => GateDevice::latest('id')->get(), 'guards' => GateGuard::orderBy('name')->get(), 'vehicles' => Vehicle::where('kind', 'shared')->where('portal_enabled', true)->orderBy('plate')->get(),
            'events' => GateEvent::latest('id')->paginate(25)->withQueryString()]);
    }

    public function createDevice(Request $r)
    {
        $this->admin($r);
        $d = $r->validate(['name' => 'required|string|max:160']);
        $code = strtoupper(Str::random(16));
        $device = GateDevice::create(['name' => $d['name'], 'activation_hash' => hash('sha256', $code), 'activation_expires_at' => now()->addMinutes(10)]);
        AuditService::record($r->user(), 'gate.device_created', $device);

        return response()->json(['code' => $code, 'expires_at' => $device->activation_expires_at]);
    }

    public function revokeDevice(Request $r, GateDevice $device)
    {
        $this->admin($r);
        $d = $r->validate(['reason' => 'required|string|min:3|max:2000']);
        DB::transaction(function () use ($r, $device, $d) {
            $device = GateDevice::lockForUpdate()->findOrFail($device->id);
            $device->update(['revoked_at' => now(), 'activation_hash' => null]);
            GateShift::where('gate_device_id', $device->id)->whereNull('ended_at')->update(['ended_at' => now()]);
            AuditService::record($r->user(), 'gate.device_revoked', $device, $d);
        });

        return back()->with('success', 'Perangkat dicabut.');
    }

    public function saveGuard(Request $r, ?GateGuard $guard = null)
    {
        $this->admin($r);
        $d = $r->validate(['name' => 'required|string|max:160', 'pin' => ($guard ? 'nullable' : 'required').'|digits:6', 'active' => 'required|boolean', 'reason' => $guard ? 'required|string|min:3|max:2000' : 'nullable']);
        DB::transaction(function () use ($r, $guard, $d) {
            if ($guard) {
                $guard = GateGuard::lockForUpdate()->findOrFail($guard->id);
            }
            $values = ['name' => $d['name'], 'active' => $d['active']];
            if (! empty($d['pin'])) {
                $values['pin_hash'] = Hash::make($d['pin']);
            }
            if ($guard) {
                $guard->update($values);
                GateShift::where('gate_guard_id', $guard->id)->whereNull('ended_at')->update(['ended_at' => now()]);
            } else {
                $guard = GateGuard::create($values);
            }
            AuditService::record($r->user(), 'gate.guard_saved', $guard, collect($d)->except('pin')->all());
        });

        return back()->with('success', 'Identitas petugas tersimpan.');
    }

    public function correct(Request $r, Vehicle $vehicle)
    {
        $this->admin($r);
        $d = $r->validate(['position' => 'required|in:inside,outside,unknown', 'version' => 'required|integer', 'reason' => 'required|string|min:3|max:2000', 'submission_key' => 'required|uuid']);
        DB::transaction(function () use ($r, $vehicle, $d) {
            $v = Vehicle::lockForUpdate()->findOrFail($vehicle->id);
            abort_unless($v->kind === 'shared' && $v->portal_enabled, 422);
            $old = GateEvent::where('submission_key', $d['submission_key'])->first();
            if ($old) {
                abort_unless($old->actor_id === $r->user()->id && $old->vehicle_id === $v->id && $old->action === 'correction', 409);

                return;
            }
            abort_if($v->gate_version !== (int) $d['version'], 409, 'Posisi berubah. Muat ulang.');
            GateEvent::create(['vehicle_id' => $v->id, 'actor_id' => $r->user()->id, 'submission_key' => $d['submission_key'], 'action' => 'correction', 'result' => 'accepted', 'reason' => $d['reason'], 'snapshot' => ['plate' => $v->plate, 'from_position' => $v->gate_position, 'to_position' => $d['position'], 'actor' => $r->user()->name]]);
            $v->update(['gate_position' => $d['position'], 'gate_version' => $v->gate_version + 1]);
            AuditService::record($r->user(), 'gate.position_corrected', $v, $d);
        });

        return back()->with('success', 'Posisi kendaraan tercatat dengan histori koreksi.');
    }
}
