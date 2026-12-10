<?php

use App\Models\PortalDraft;
use App\Models\User;
use App\Services\CaseService;
use App\Services\DraftService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;

$root = dirname(__DIR__, 2);
chdir($root);
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->loadEnvironmentFrom('.env.testing');
$app->make(Kernel::class)->bootstrap();
if (! app()->environment('testing') || config('database.connections.pgsql.database') !== 'ut_portal_test') {
    throw new RuntimeException('Dedicated test DB only.');
}
[$script,$actor,$draft,$mode,$barrier,$slot] = $argv;
file_put_contents($barrier.'.ready-'.$slot, 'ready');
$deadline = microtime(true) + 10;
while (! is_file($barrier)) {
    if (microtime(true) > $deadline) {
        exit(2);
    }usleep(10000);
}
$u = User::findOrFail($actor);
$s = app(DraftService::class);
try {
    if ($mode === 'limit') {
        $s->create($u, 'it', null, ['title' => 'Concurrent draft']);
        echo 'created';
    } elseif ($mode === 'consume') {
        echo $s->consume($u, (int) $draft, 1, 'it', null, fn ($photos) => '/cases/'.app(CaseService::class)->create($u, ['kind' => 'it', 'title' => 'Concurrent IT report', 'description' => 'Concurrent submit verification'], $photos)->id);
    } else {
        DB::transaction(function () use ($s, $u, $draft, $slot) {
            $d = PortalDraft::whereKey($draft)->lockForUpdate()->firstOrFail();
            $s->owned($u, $d);
            $s->revision($d, 1);
            $d->payload = ['title' => 'Tab '.$slot];
            $s->touch($d);
        });
        echo 'saved';
    }
} catch (ValidationException) {
    echo 'limited';
} catch (HttpException $e) {
    if ($e->getStatusCode() !== 409) {
        throw $e;
    }echo 'conflict';
}
