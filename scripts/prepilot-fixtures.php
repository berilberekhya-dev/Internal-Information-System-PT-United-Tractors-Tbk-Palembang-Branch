<?php

use App\Models\Team;
use App\Models\User;
use App\Models\Vehicle;
use App\Support\Organization;
use Illuminate\Contracts\Console\Kernel;

chdir(dirname(__DIR__));
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
$db = config('database.connections.pgsql.database');
$qa = preg_match('/^ut_portal_browser_\d+$/', $db) === 1;
if (! app()->environment('local') || ! config('portal.demo') || ($db !== 'ut_portal_prepilot_adm' && ! $qa)) {
    throw new RuntimeException('Only isolated prepilot or browser fixture databases are permitted.');
}
foreach (['SUPERADMIN' => 'superadmin.prepilot', 'DEVELOPER' => 'developer.prepilot'] as $role => $id) {
    if (! User::where('employee_id', $id)->exists()) {
        $password = $qa ? env('DEMO_PASSWORD') : env($role.'_PASSWORD');
        if (! $password) {
            throw new RuntimeException('System account initial password missing.');
        }
        User::create(['employee_id' => $id, 'email' => $id.'@prepilot.invalid', 'name' => Organization::SYSTEM_ROLES[$role][0], 'role_code' => $role, 'department' => null, 'password' => $password, 'capabilities' => [], 'active' => true, 'must_change_password' => ! $qa, 'location' => 'Prepilot fiktif Palembang']);
    }
}
if (! User::where('employee_id', 'it_pic.prepilot')->exists()) {
    $pic = User::create(['employee_id' => 'it_pic.prepilot', 'email' => 'it_pic@prepilot.invalid', 'name' => 'Dimas Prasetya', 'role_code' => 'IT_OFFICER', 'department' => 'ADM', 'password' => env('DEMO_PASSWORD'), 'capabilities' => [], 'active' => true, 'must_change_password' => false, 'location' => 'Prepilot fiktif']);
    Team::where('code', 'IT')->firstOrFail()->users()->attach($pic);
}
if (! $qa && ! Vehicle::where('plate', 'BG 2044 UT')->exists()) {
    Vehicle::create(['plate' => 'BG 2044 UT', 'name' => 'Toyota Avanza', 'kind' => 'official', 'holder_id' => User::where('role_code', 'SECURITY')->firstOrFail()->id, 'approver_id' => User::where('role_code', 'ADH')->firstOrFail()->id, 'backup_approver_id' => User::where('role_code', 'BM')->firstOrFail()->id, 'optional_equipment' => []]);
}
echo "Prepilot role and replacement-PIC fixtures ready; existing accounts retained.\n";
