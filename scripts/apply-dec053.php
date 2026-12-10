<?php

use App\Models\User;
use App\Models\Vehicle;
use App\Services\AuditService;
use App\Services\SessionRevocation;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

// Authorized, idempotent classification/capability rollout. Never seeds or resets records.
chdir(dirname(__DIR__));
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
$db = config('database.connections.pgsql.database');
if (! app()->environment('local') || ! in_array(config('database.connections.pgsql.host'), ['127.0.0.1', 'localhost'], true)
    || ! ($db === 'ut_portal_prepilot_adm' || preg_match('/^ut_portal_browser_\d+$/', $db))) {
    throw new RuntimeException('Named isolated local environment required.');
}
$counts = ['classified' => 0, 'secretary_grants' => 0];
DB::transaction(function () use (&$counts) {
    foreach (Vehicle::where('kind', 'official')->where('portal_enabled', true)->lockForUpdate()->get() as $v) {
        $v->update(['portal_enabled' => false]);
        AuditService::record(null, 'vehicle.excluded_from_portal', $v, ['decision' => 'DEC-053', 'kind' => 'official', 'history_preserved' => true]);
        $counts['classified']++;
    }
    foreach (User::where('role_code', 'SECRETARY')->where('active', true)->lockForUpdate()->get() as $u) {
        if (in_array('manage_letters', $u->capabilities ?? [], true)) {
            continue;
        }
        $u->update(['capabilities' => [...($u->capabilities ?? []), 'manage_letters']]);
        SessionRevocation::revoke($u);
        AuditService::record(null, 'user.letter_capability_granted', $u, ['decision' => 'DEC-053', 'capability' => 'manage_letters']);
        $counts['secretary_grants']++;
    }
});
echo json_encode(['database' => $db, ...$counts, 'reset' => false], JSON_THROW_ON_ERROR).PHP_EOL;
