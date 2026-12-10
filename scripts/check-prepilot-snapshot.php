<?php

use App\Http\Controllers\FeedbackController;
use App\Models\Attachment;
use App\Models\FeedbackReport;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

chdir(dirname(__DIR__));
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
$database = config('database.connections.pgsql.database');
if (! app()->environment('local') || ! preg_match('/^ut_portal_(prepilot_adm|restore_\d+)$/', $database)
    || ! in_array(config('database.connections.pgsql.host'), ['127.0.0.1', 'localhost'], true)) {
    throw new RuntimeException('Only local prepilot or its isolated restore is allowed.');
}
$manager = User::where('employee_id', 'developer.prepilot')->where('active', true)->firstOrFail();
$superadmin = User::where('employee_id', 'superadmin.prepilot')->where('active', true)->firstOrFail();
if (! $manager->canManageFeedback() || $manager->hasCapability('manage_users') || ! $superadmin->hasCapability('manage_users') || $superadmin->isHead()) {
    throw new RuntimeException('Restored system role capabilities differ.');
}
$references = 0;
foreach (Attachment::cursor() as $attachment) {
    if (! Storage::disk('local')->exists($attachment->path)) {
        throw new RuntimeException('Private attachment reference is missing.');
    }
    $references++;
}
$reports = FeedbackReport::with(['reporter', 'comments.author', 'comments.attachments', 'events.actor', 'attachments'])->get();
foreach ($reports as $report) {
    if (! $report->reporter || ! $report->events->count() || $report->events->contains(fn ($event) => ! $event->actor)
        || $report->comments->contains(fn ($comment) => ! $comment->author)) {
        throw new RuntimeException('Feedback relationship missing after restore.');
    }
}
$digests = [];
foreach (['users', 'vehicles', 'vehicle_requests', 'case_records', 'feedback_reports', 'feedback_comments', 'feedback_events', 'attachments'] as $table) {
    $digests[$table] = hash('sha256', DB::table($table)->orderBy('id')->get()->toJson());
}
if (in_array('--export', $argv, true)) {
    if ($database !== 'ut_portal_prepilot_adm') {
        throw new RuntimeException('Exports only use the active prepilot source.');
    }
    $folder = base_path('.runtime/prepilot-adm/exports');
    if (! is_dir($folder)) {
        mkdir($folder, 0700, true);
    }
    foreach (['md', 'csv'] as $format) {
        $request = Request::create('/feedback/export', 'GET', ['format' => $format]);
        $request->setUserResolver(fn () => $manager);
        ob_start();
        app(FeedbackController::class)->export($request)->sendContent();
        file_put_contents($folder.'/feedback-'.date('Ymd-His').'.'.$format, ob_get_clean());
    }
}
echo json_encode(['database' => $database, 'reports' => $reports->count(), 'attachment_references' => $references, 'roles_valid' => true, 'digests' => $digests]).PHP_EOL;
