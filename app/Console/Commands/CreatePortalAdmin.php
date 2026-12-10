<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\AuditService;
use App\Support\Organization;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;

class CreatePortalAdmin extends Command
{
    protected $signature = 'portal:admin {employee_id} {name} {--role=IT_OFFICER}';

    protected $description = 'Membuat admin pertama tanpa password di command history';

    public function handle(): int
    {
        $id = $this->argument('employee_id');
        $role = $this->option('role');
        if (! isset(Organization::ROLES[$role]) || User::where('employee_id', $id)->exists()) {
            $this->error('Role tidak dikenal atau ID sudah terdaftar.');

            return self::FAILURE;
        }
        $password = $this->secret('Password awal (minimal 12 karakter)');
        $confirmation = $this->secret('Ulangi password awal');
        $validator = Validator::make(['employee_id' => $id, 'name' => $this->argument('name'), 'password' => $password, 'password_confirmation' => $confirmation], ['employee_id' => 'required|alpha_dash|max:80', 'name' => 'required|string|max:160', 'password' => 'required|string|min:12|max:128|confirmed']);
        if ($validator->fails()) {
            $this->error($validator->errors()->first());

            return self::FAILURE;
        }
        $u = User::create(['employee_id' => $id, 'name' => $this->argument('name'), 'email' => $id.'@portal.invalid', 'password' => $password, 'role_code' => $role, 'department' => Organization::ROLES[$role][1], 'capabilities' => ['manage_users'], 'active' => true, 'must_change_password' => true, 'location' => 'Palembang']);
        AuditService::record($u, 'user.bootstrap_admin', $u);
        $this->info('Admin dibuat. Wajib mengganti password pada login pertama.');

        return self::SUCCESS;
    }
}
