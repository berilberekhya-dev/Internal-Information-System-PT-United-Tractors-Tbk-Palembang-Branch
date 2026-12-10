<?php

use App\Models\FeedbackReport;
use App\Models\User;
use App\Services\FeedbackService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Validation\ValidationException;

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
$s = app(FeedbackService::class);
try {
    if ($mode === 'create') {
        echo $s->create($u, ['type' => 'idea', 'title' => 'Concurrent feedback', 'description' => 'Concurrency scenario', 'page' => '/home', 'submission_key' => 'b5a2fc3c-c0b1-4e2d-bf6f-aebc492008ad'], [])->id;
    } else {
        $s->change($u, FeedbackReport::findOrFail($draft), 1, 'status', $slot === '0' ? 'in_progress' : 'blocked', 'Concurrency decision');
        echo 'saved';
    }
} catch (ValidationException) {
    echo 'conflict';
}
