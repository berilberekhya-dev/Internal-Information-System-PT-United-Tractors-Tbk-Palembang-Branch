<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\CaseRecord;
use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use App\Services\AccountDependencies;
use App\Services\AuditService;
use App\Services\SessionRevocation;
use App\Support\ListQuery;
use App\Support\Organization;
use App\Support\UiText;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class AdminController extends Controller
{
    private function cap(Request $r, string $cap): void
    {
        abort_unless($r->user()->hasCapability($cap), 403);
    }

    public function users(Request $r)
    {
        $this->cap($r, 'manage_users');
        $filters = $r->validate(['q' => 'nullable|string|max:160', 'role' => 'nullable|in:'.implode(',', array_keys(Organization::roles())), 'active' => 'nullable|in:0,1']);
        $q = User::orderBy('name');
        ListQuery::search($q, $r, ['name', 'employee_id']);
        if ($r->filled('role')) {
            $q->where('role_code', $r->input('role'));
        }
        if ($r->filled('active')) {
            $q->where('active', $r->input('active') === '1');
        }
        $page = $q->paginate(25)->withQueryString();
        $editor = $r->input('editor');
        $record = $editor === 'user' && $r->filled('record') ? User::findOrFail($r->integer('record')) : null;

        return Inertia::render('AdminUsers', ['users' => $editor === 'team' ? User::orderBy('name')->get() : $page->items(), 'usersPage' => $page, 'editorRecord' => $record, 'filters' => $filters, 'roles' => $r->user()->role_code === 'SUPERADMIN' ? Organization::roles() : Organization::ROLES, 'capabilities' => Organization::CAPABILITIES, 'teams' => Team::with('users')->get()]);
    }

    public function storeUser(Request $r)
    {
        $this->cap($r, 'manage_users');
        $d = $r->validate(['employee_id' => 'required|regex:/^[\pL\pN_.-]+$/u|max:80|unique:users', 'name' => 'required|string|max:160', 'password' => 'required|string|min:12|max:128', 'role_code' => ['required', Rule::in(array_keys(Organization::roles()))], 'location' => 'nullable|string|max:160', 'capabilities' => 'nullable|array', 'capabilities.*' => Rule::in(Organization::CAPABILITIES)]);
        abort_unless(! isset(Organization::SYSTEM_ROLES[$d['role_code']]) || $r->user()->role_code === 'SUPERADMIN', 403);
        $d['capabilities'] = isset(Organization::SYSTEM_ROLES[$d['role_code']]) ? [] : ($d['capabilities'] ?? []);
        abort_if($r->user()->role_code !== 'SUPERADMIN' && in_array('manage_letters', $d['capabilities'], true), 403);
        $d['department'] = Organization::roles()[$d['role_code']][1];
        $d['email'] = $d['employee_id'].'@portal.invalid';
        DB::transaction(function () use ($r, $d) {
            $u = User::create([...$d, 'active' => true, 'must_change_password' => true]);
            AuditService::record($r->user(), 'user.created', $u, ['role' => $u->role_code]);
        });

        return back()->with('success', UiText::translate('Akun dibuat; pengguna wajib mengganti password awal.'));
    }

    public function updateUser(Request $r, User $user)
    {
        $this->cap($r, 'manage_users');
        $d = $r->validate(['name' => 'required|string|max:160', 'role_code' => ['required', Rule::in(array_keys(Organization::roles()))], 'location' => 'nullable|string|max:160', 'active' => 'required|boolean', 'capabilities' => 'present|array', 'capabilities.*' => Rule::in(Organization::CAPABILITIES), 'password' => 'nullable|string|min:12|max:128', 'deactivation_reason' => 'nullable|string|min:3|max:2000', 'acknowledge_impact' => 'nullable|boolean']);
        abort_unless((! $user->isSystemRole() && ! isset(Organization::SYSTEM_ROLES[$d['role_code']])) || $r->user()->role_code === 'SUPERADMIN', 403);
        if (isset(Organization::SYSTEM_ROLES[$d['role_code']])) {
            $d['capabilities'] = [];
        }
        if ($user->id === $r->user()->id && (! $d['active'] || ($d['role_code'] !== 'SUPERADMIN' && ! in_array('manage_users', $d['capabilities'], true)))) {
            throw ValidationException::withMessages(['action' => UiText::translate('Jangan menonaktifkan akun atau hak admin sendiri.')]);
        }
        DB::transaction(function () use ($r, $user, $d) {
            // Serialize system-role changes so two removals cannot delete the final active administrator.
            User::where('role_code', 'SUPERADMIN')->orderBy('id')->lockForUpdate()->get();
            $row = User::lockForUpdate()->findOrFail($user->id);
            abort_if($r->user()->role_code !== 'SUPERADMIN' && in_array('manage_letters', $row->capabilities ?? [], true) !== in_array('manage_letters', $d['capabilities'], true), 403);
            abort_unless((! $row->isSystemRole() && ! isset(Organization::SYSTEM_ROLES[$d['role_code']])) || User::whereKey($r->user()->id)->value('role_code') === 'SUPERADMIN', 403);
            if ($row->role_code === 'SUPERADMIN' && $row->active && (! $d['active'] || $d['role_code'] !== 'SUPERADMIN') && User::where('role_code', 'SUPERADMIN')->where('active', true)->count() <= 1) {
                throw ValidationException::withMessages(['action' => UiText::translate('Superadmin aktif terakhir harus dipertahankan.')]);
            }
            $rightsChanged = $row->role_code !== $d['role_code'] || $row->capabilities !== $d['capabilities'];
            $disabling = $row->active && ! $d['active'];
            if ($disabling && (! trim($d['deactivation_reason'] ?? '') || ! ($d['acknowledge_impact'] ?? false))) {
                throw ValidationException::withMessages(['deactivation_reason' => UiText::translate('Tulis alasan dan konfirmasikan dampak penonaktifan.')]);
            }
            $dependencies = $disabling ? app(AccountDependencies::class)->forUser($row) : null;
            $reset = ! empty($d['password']);
            $changes = collect($d)->except(['deactivation_reason', 'acknowledge_impact'])->all();
            $changes['department'] = Organization::roles()[$d['role_code']][1];
            if ($reset) {
                $changes['must_change_password'] = true;
            } else {
                unset($changes['password']);
            }
            $row->update($changes);
            AuditService::record($r->user(), 'user.updated', $row, ['role' => $row->role_code, 'capabilities' => $row->capabilities, 'active' => $row->active, 'reason' => $disabling ? $d['deactivation_reason'] : null, 'dependencies' => $dependencies]);
            if ($reset || $disabling || $rightsChanged) {
                DB::afterCommit(fn () => SessionRevocation::revoke($row));
            }
        });

        return back()->with('success', UiText::translate('Akun diperbarui.'));
    }

    public function dependencies(Request $r, User $user, AccountDependencies $service)
    {
        $this->cap($r, 'manage_users');

        return response()->json($service->forUser($user));
    }

    public function team(Request $r)
    {
        $this->cap($r, 'manage_users');
        $d = $r->validate(['id' => 'nullable|exists:teams,id', 'name' => 'required|string|max:120', 'code' => ['required', 'regex:/^[A-Z0-9_]+$/', 'max:30', Rule::unique('teams')->ignore($r->input('id'))], 'user_ids' => 'present|array', 'user_ids.*' => ['exists:users,id', Rule::exists('users', 'id')->where('active', true)]]);
        DB::transaction(function () use ($r, $d) {
            if (! empty($d['id'])) {
                $team = Team::lockForUpdate()->findOrFail($d['id']);
                $removed = $team->users()->pluck('users.id')->diff($d['user_ids']);
                if (CaseRecord::where('team_id', $team->id)->where('status', 'open')->whereIn('pic_id', $removed)->lockForUpdate()->get(['id'])->isNotEmpty()) {
                    throw ValidationException::withMessages(['user_ids' => UiText::translate('Alihkan PIC laporan terbuka sebelum menghapus anggota tim.')]);
                }
                if ($team->code !== $d['code']) {
                    throw ValidationException::withMessages(['code' => UiText::translate('Kode tim yang sudah ada tidak dapat diubah.')]);
                }$team->update(['name' => $d['name']]);
            } else {
                $team = Team::create(collect($d)->only(['name', 'code'])->all());
            }$team->users()->sync($d['user_ids']);
            AuditService::record($r->user(), 'team.updated', $team, ['user_ids' => $d['user_ids']]);
        });

        return back()->with('success', UiText::translate('Tim diperbarui.'));
    }

    public function vehicles(Request $r)
    {
        $this->cap($r, 'manage_vehicles');
        $filters = $r->validate(['q' => 'nullable|string|max:160', 'kind' => 'nullable|in:official,shared', 'active' => 'nullable|in:0,1', 'condition' => 'nullable|in:normal,problem,maintenance']);
        $q = Vehicle::with(['holder', 'approver', 'backupApprover'])->orderBy('plate');
        ListQuery::search($q, $r, ['plate', 'name'], ['holder' => ['name'], 'approver' => ['name']]);
        foreach (['kind', 'condition'] as $field) {
            if ($r->filled($field)) {
                $q->where($field, $r->input($field));
            }
        }
        if ($r->filled('active')) {
            $q->where('active', $r->input('active') === '1');
        }
        $page = $q->paginate(25)->withQueryString();

        return Inertia::render('AdminVehicles', ['vehicles' => $page->items(), 'vehiclesPage' => $page, 'filters' => $filters, 'editorRecord' => $r->filled('record') ? Vehicle::findOrFail($r->integer('record')) : null, 'users' => $r->filled('editor') ? User::where('active', true)->orderBy('name')->get(['id', 'name', 'employee_id']) : []]);
    }

    public function saveVehicle(Request $r, ?Vehicle $vehicle = null)
    {
        $this->cap($r, 'manage_vehicles');
        abort_if($vehicle && $vehicle->kind !== 'shared', 422, 'Kendaraan holder/dinas di luar layanan portal. Histori dipertahankan.');
        $d = $r->validate(['plate' => ['required', 'string', 'max:30', Rule::unique('vehicles')->ignore($vehicle?->id)], 'name' => 'required|string|max:160', 'kind' => 'required|in:shared', 'holder_id' => ['nullable', 'required_if:kind,official', Rule::exists('users', 'id')->where('active', true)], 'approver_id' => ['required', Rule::exists('users', 'id')->where('active', true)], 'backup_approver_id' => ['nullable', 'different:approver_id', Rule::exists('users', 'id')->where('active', true)], 'condition' => 'required|in:normal,problem,maintenance', 'active' => 'required|boolean', 'optional_equipment' => 'present|array', 'optional_equipment.*' => Rule::in(['buggy_whip', 'radio', 'four_wd'])]);
        if ($d['kind'] === 'shared') {
            $d['holder_id'] = null;
        }
        DB::transaction(function () use ($r, $vehicle, $d) {
            if ($vehicle) {
                $row = Vehicle::lockForUpdate()->findOrFail($vehicle->id);
                $row->update([...$d, 'version' => $row->version + 1, 'valid_p2h_on' => null]);
                $row->requests()->where('status', 'pending')->update(['status' => 'stale']);
            } else {
                $row = Vehicle::create($d);
            }
            AuditService::record($r->user(), 'vehicle.master_updated', $row, collect($d)->except('optional_equipment')->all());
        });

        return back()->with('success', UiText::translate('Data kendaraan disimpan.'));
    }

    public function saveAsset(Request $r, ?Asset $asset = null)
    {
        $this->cap($r, 'manage_assets');
        $d = $r->validate(['asset_number' => ['required', 'string', 'max:100', Rule::unique('assets')->ignore($asset?->id)], 'serial_number' => ['required', 'string', 'max:160', Rule::unique('assets')->ignore($asset?->id)], 'material' => 'required|in:pc,laptop', 'brand' => 'required|string|max:160', 'condition' => 'required|in:normal,suboptimal', 'location' => 'required|string|max:160', 'user_id' => ['nullable', Rule::exists('users', 'id')->where('active', true)], 'external_name' => 'nullable|string|max:160', 'external_position' => 'nullable|string|max:160', 'external_organization' => 'nullable|string|max:160', 'pic_id' => ['required', Rule::exists('users', 'id')->where('active', true)]]);
        if (! empty($d['user_id']) && ! empty($d['external_name'])) {
            throw ValidationException::withMessages(['external_name' => UiText::translate('Pilih pengguna UT atau mitra, bukan keduanya.')]);
        }
        if (! empty($d['user_id'])) {
            $d = [...$d, 'external_name' => null, 'external_position' => null, 'external_organization' => null];
        }
        DB::transaction(function () use ($r, $asset, $d) {
            if ($asset) {
                $a = Asset::lockForUpdate()->findOrFail($asset->id);
                $previous = $a->only(['user_id', 'external_name', 'pic_id']);
                $a->update([...$d, 'version' => $a->version + 1]);
            } else {
                $a = Asset::create($d);
                $previous = null;
            }
            AuditService::record($r->user(), 'asset.master_updated', $a, ['previous' => $previous, 'current' => $a->only(['user_id', 'external_name', 'pic_id'])]);
        });

        return back()->with('success', UiText::translate('Master aset disimpan.'));
    }
}
