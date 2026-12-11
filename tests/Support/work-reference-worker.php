<?php

use App\Services\WorkReference;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Carbon;

// One process that issues a short reference at the same moment as its siblings (tests/Concurrency/WorkReferenceConcurrencyTest).
$root = dirname(__DIR__, 2);
chdir($root);
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->loadEnvironmentFrom('.env.testing');
$app->make(Kernel::class)->bootstrap();
if (! app()->environment('testing') || config('database.connections.pgsql.database') !== 'ut_portal_test') {
    throw new RuntimeException('QA database required.');
}
[$script, $file, $barrier, $slot] = $argv;
$data = json_decode(file_get_contents($file), true, 512, JSON_THROW_ON_ERROR);
file_put_contents($barrier.'.ready-'.$slot, 'ready');
$deadline = microtime(true) + 10;
while (! is_file($barrier)) {
    if (microtime(true) > $deadline) {
        exit(2);
    }
    usleep(10000);
}
echo WorkReference::issue($data['kind'], $data['record_id'], Carbon::parse($data['at']));
