<?php

use App\Models\StPerson;
use App\Models\User;
use App\Services\St\Notices;
use App\Services\St\Workflow;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

$root = dirname(__DIR__, 2);
chdir($root);
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->loadEnvironmentFrom('.env.testing');
$app->make(Kernel::class)->bootstrap();
if (! app()->environment('testing') || config('database.connections.pgsql.database') !== 'ut_portal_test') {
    exit(2);
}
[, $base,$slot] = $argv;
$d = json_decode(file_get_contents($base.'.json'), true, 512, JSON_THROW_ON_ERROR);
Carbon::setTestNow(Carbon::parse($d['at'])->utc());
file_put_contents($base.'.ready'.$slot, '1');
$end = microtime(true) + 20;
while (! is_file($base)) {
    if (microtime(true) > $end) {
        exit(3);
    } usleep(10000);
}
try {
    match ($d['action']) {
        'submit' => app(Workflow::class)->submit(StPerson::findOrFail($d['owner']), $d['data']),
        'decide' => app(Workflow::class)->decide(User::findOrFail($d['user']), $d['id'], $d['step'], 'approved', null),
        'tick' => app(Notices::class)->tick(),
    };
    echo 'ok';
} catch (HttpExceptionInterface $e) {
    echo $e->getStatusCode();
}
