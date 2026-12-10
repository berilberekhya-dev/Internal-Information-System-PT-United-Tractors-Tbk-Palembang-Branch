<?php

use App\Http\Controllers\LetterController;
use App\Models\User;
use App\Services\GateService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Request;
use Illuminate\Session\ArraySessionHandler;
use Illuminate\Session\Store;
use Illuminate\Validation\ValidationException;

$root = dirname(__DIR__, 2);
chdir($root);
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->loadEnvironmentFrom('.env.testing');
$app->make(Kernel::class)->bootstrap();
if (! app()->environment('testing') || config('database.connections.pgsql.database') !== 'ut_portal_test') {
    throw new RuntimeException('QA database required.');
}
config(['portal.demo' => true]);
[$script,$file,$barrier,$slot] = $argv;
$data = json_decode(file_get_contents($file), true, 512, JSON_THROW_ON_ERROR);
$request = Request::create($data['mode'] === 'gate' ? '/gate/crossing' : '/letters', 'POST', $data['payload']);
$request->headers->set('Accept', 'application/json');
$store = new Store('qa-gate', new ArraySessionHandler(120));
$store->put($data['session'] ?? []);
$request->setLaravelSession($store);
$app->instance('request', $request);
if (isset($data['user_id'])) {
    $request->setUserResolver(fn () => User::findOrFail($data['user_id']));
}
file_put_contents($barrier.'.ready-'.$slot, 'ready');
$deadline = microtime(true) + 10;
while (! is_file($barrier)) {
    if (microtime(true) > $deadline) {
        exit(2);
    } usleep(10000);
}
try {
    if ($data['mode'] === 'gate') {
        $event = app(GateService::class)->crossing($request, $data['payload']);
        echo 'accepted:'.$event->id;
    } else {
        app(LetterController::class)->save($request);
        echo 'saved';
    }
} catch (ValidationException) {
    echo 'denied';
}
