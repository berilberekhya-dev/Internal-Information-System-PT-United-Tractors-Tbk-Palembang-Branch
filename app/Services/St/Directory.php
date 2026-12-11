<?php

namespace App\Services\St;

use App\Models\StPerson;
use App\Models\User;
use App\Services\EventService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

class Directory
{
    public const ROUTES = ['Mekanik' => ['SUPERVISOR', 'SDH', 'ADH'], 'Staff Part' => ['PDH', 'ADH'], 'Staff Adm' => ['ADH'], 'Business Consultant' => ['BM', 'ADH']];

    public const CATEGORIES = ['UPD', 'BBM', 'HOTEL', 'TIKET', 'TAXI', 'LAIN-LAIN'];

    /** True once the Surat Tugas tables exist; the answer cannot go back to false, so it is asked once per process. */
    public static function enabled(): bool
    {
        static $ready = false;

        return $ready = $ready || Schema::hasTable('st_people');
    }

    public static function staff(?User $user): ?StPerson
    {
        if (! $user || ! $user->active) {
            return null;
        }

        return StPerson::where('user_id', $user->id)->where('active', true)->whereNotNull('duty')->where('duty', $user->role_code)->first();
    }

    public static function recipients(string $branch, string $role)
    {
        return StPerson::join('users', 'users.id', '=', 'st_people.user_id')
            ->where('st_people.active', true)->where('users.active', true)->where('st_people.branch', $branch)
            ->where('st_people.duty', $role)->where('users.role_code', $role)->select('st_people.*');
    }

    public static function route(StPerson $employee): array
    {
        $roles = self::ROUTES[$employee->classification] ?? [];
        $assigned = DB::table('st_reporting')->where('person_id', $employee->id)->pluck('user_id', 'role');
        $route = [];
        foreach ($roles as $role) {
            $staff = self::recipients($employee->branch, $role)->where('users.id', $assigned[$role] ?? 0)->first();
            if (! $staff || $staff->id === $employee->id) {
                break;
            }
            $route[] = ['role' => $role, 'user_id' => $staff->user_id, 'assigned_name' => $staff->name];
        }
        if (! $roles || count($route) !== count($roles) || ! self::recipients($employee->branch, 'CASHIER')->exists()) {
            throw ValidationException::withMessages(['route' => 'Penugasan persetujuan atau Cashier belum lengkap. Hubungi pengelola data pegawai cabang.']);
        }

        return $route;
    }

    public static function reportIssue(StPerson $person): void
    {
        app(EventService::class)->notify(User::where('active', true)->where('role_code', 'SUPERADMIN')->pluck('id'),
            'st-config:'.$person->id.':'.now()->toDateString(), 'Periksa penugasan Surat Tugas', 'Periksa master pegawai dan penugasan cabang.', '/kelola/akun');
    }
}
