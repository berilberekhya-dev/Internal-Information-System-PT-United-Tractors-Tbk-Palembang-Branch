<?php

use App\Models\FeedbackReport;
use App\Models\User;
use App\Services\FeedbackService;
use Illuminate\Contracts\Console\Kernel;

chdir(dirname(__DIR__));
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
if (! app()->environment('local') || config('database.connections.pgsql.database') !== 'ut_portal_prepilot_adm') {
    throw new RuntimeException('Only the local prepilot database is allowed.');
}
$file = realpath($argv[1] ?? '');
$allowed = realpath(base_path('work/prepilot'));
if (! $file || ! $allowed || ! str_starts_with(strtolower($file), strtolower($allowed).DIRECTORY_SEPARATOR)) {
    throw new RuntimeException('Audit manifest must be in the project work/prepilot folder.');
}
$issues = json_decode(file_get_contents($file), true, 512, JSON_THROW_ON_ERROR);
$actor = User::where('employee_id', 'developer.prepilot')->where('active', true)->firstOrFail();
$service = app(FeedbackService::class);
$created = 0;
foreach ($issues as $issue) {
    if (FeedbackReport::where('source', 'audit')->where('scenario_code', $issue['id'])->exists()) {
        continue;
    }
    $hex = substr(hash('sha256', 'prepilot-audit:'.$issue['id']), 0, 32);
    $hex[12] = '4';
    $hex[16] = '8';
    $key = substr($hex, 0, 8).'-'.substr($hex, 8, 4).'-'.substr($hex, 12, 4).'-'.substr($hex, 16, 4).'-'.substr($hex, 20);
    $f = $service->create($actor, ['submission_key' => $key, 'type' => 'bug', 'title' => $issue['title'], 'description' => $issue['description'], 'page' => $issue['page'], 'scenario_code' => $issue['id'], 'steps' => $issue['steps'], 'actual_result' => $issue['actual'], 'expected_result' => $issue['expected']], [], 'audit');
    if (($issue['target_state'] ?? 'ready_for_test') === 'backlog') {
        $service->comment($actor, $f, ['submission_key' => $key, 'body' => $issue['fix'].' Bukti: '.$issue['evidence']], []);
    } else {
        $service->change($actor, $f->fresh(), $f->fresh()->revision, 'status', 'in_progress', 'Temuan audit otomatis; bukan hasil UAT peserta.');
        $service->change($actor, $f->fresh(), $f->fresh()->revision, 'status', 'dev_done', $issue['fix']);
        $service->change($actor, $f->fresh(), $f->fresh()->revision, 'status', 'ready_for_test', 'Tes otomatis lulus: '.$issue['evidence'].'. Peserta/pengelola dapat menguji ulang; belum merupakan signoff manusia.');
    }
    $created++;
}
echo json_encode(['created' => $created, 'source' => 'audit', 'human_uat_asserted' => false]).PHP_EOL;
