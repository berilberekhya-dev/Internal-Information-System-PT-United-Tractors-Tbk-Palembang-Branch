<?php

use App\Models\User;
use App\Models\VehicleRequest;
use App\Services\VehicleService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Validation\ValidationException;

$root = dirname(__DIR__, 2);
chdir($root);
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->loadEnvironmentFrom('.env.testing');
$app->make(Kernel::class)->bootstrap();
if (! app()->environment('testing') || config('database.connections.pgsql.database') !== 'ut_portal_test') {
    throw new RuntimeException('Worker concurrency hanya database tes.');
}
[$script,$actor,$request,$barrier,$slot] = $argv;
file_put_contents($barrier.'.ready-'.$slot, 'ready');
$deadline = microtime(true) + 10;
while (! is_file($barrier)) {
    if (microtime(true) > $deadline) {
        exit(2);
    }usleep(10000);
}
try {
    app(VehicleService::class)->decide(User::findOrFail($actor), VehicleRequest::findOrFail($request), true, null);
    echo 'approved';
} catch (ValidationException) {
    echo 'stale';
}
