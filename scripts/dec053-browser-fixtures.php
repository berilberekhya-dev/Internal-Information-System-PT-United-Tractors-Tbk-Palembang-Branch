<?php

use App\Models\PortalNotification;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Str;

chdir(dirname(__DIR__));
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
if (! app()->environment('local') || ! preg_match('/^ut_portal_browser_\d+$/', config('database.connections.pgsql.database')) || config('database.connections.pgsql.host') !== '127.0.0.1') {
    throw new RuntimeException('Isolated browser QA only.');
}
$a = User::where('employee_id', 'adh.demo')->firstOrFail();
$v = Vehicle::create(['plate' => 'BG QA '.substr(strtoupper(bin2hex(random_bytes(3))), 0, 6), 'name' => 'Unit fiktif pos QA', 'kind' => 'shared', 'approver_id' => $a->id, 'optional_equipment' => []]);
$holder = Vehicle::where('kind', 'official')->firstOrFail();
PortalNotification::create(['user_id' => $a->id, 'dedupe_key' => 'dec053-long:'.Str::uuid(), 'payload' => ['title' => str_repeat('W', 160), 'body' => str_repeat('panjang ', 120).str_repeat('X', 500), 'href' => '/home']]);
echo json_encode(['vehicle_id' => $v->id, 'plate' => $v->plate, 'holder_id' => $holder->id]);
