<?php

use App\Models\CaseRecord;
use App\Models\FeedbackReport;
use App\Models\PortalNotification;
use App\Models\Team;
use App\Models\User;
use App\Services\CaseService;
use App\Services\FeedbackService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;

chdir(dirname(__DIR__));
require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
if (! preg_match('/^ut_portal_browser_\d+$/', config('database.connections.pgsql.database')) || ! app()->environment('local')) {
    throw new RuntimeException('Only an isolated browser database is allowed.');
}
$user = User::firstOrCreate(['employee_id' => 'pq_browser'], ['name' => 'Browser QA Staff', 'email' => 'pq@demo.invalid', 'password' => env('DEMO_PASSWORD'), 'role_code' => 'AR_OFFICER', 'department' => 'ADM', 'active' => true, 'must_change_password' => false, 'capabilities' => []]);
// This dedicated QA account may have received a broadcast in a previous suite.
PortalNotification::where('user_id', $user->id)->where('dedupe_key', 'not like', 'browser:pagination:%')->delete();
for ($i = 0; $i < 61; $i++) {
    PortalNotification::updateOrCreate(['dedupe_key' => 'browser:pagination:'.$i, 'user_id' => $user->id], ['payload' => ['title' => 'Pagination notice '.$i, 'body' => 'Isolated test only', 'href' => '/home'], 'read_at' => $i === 0 ? null : now()]);
}
// Navigation regression must also run alone, without a preceding portal scenario.
$title = 'Demo E2E · navigation fixture';
$reporter = User::where('employee_id', 'warehouse.demo')->firstOrFail();
if (! CaseRecord::where('reporter_id', $reporter->id)->where('title', $title)->exists()) {
    $pic = User::where('employee_id', 'ga_officer.demo')->firstOrFail();
    $photo = fn () => [new UploadedFile(storage_path('app/demo-evidence.jpg'), 'navigation.jpg', 'image/jpeg', null, true)];
    $cases = app(CaseService::class);
    $case = $cases->create($reporter, ['kind' => 'finding', 'team_id' => Team::where('code', 'GA')->firstOrFail()->id, 'title' => $title, 'description' => 'Isolated browser navigation fixture only.', 'location' => 'Test area'], $photo());
    $cases->assign($pic, $case, $pic->id);
    $cases->resolve($pic, $case->fresh(), 'Isolated fixture resolution.', $photo());
    $cases->verify($reporter, $case->fresh(), true, null);
}
// The font size layout matrix opens a real feedback report, so a disposable database must hold one.
if (! FeedbackReport::where('title', 'Demo E2E · feedback fixture')->exists()) {
    app(FeedbackService::class)->create($reporter, ['type' => 'bug', 'title' => 'Demo E2E · feedback fixture', 'description' => 'Isolated browser feedback fixture only.', 'page' => '/vehicles', 'expected_result' => 'Detail laporan terbuka.', 'submission_key' => (string) Str::uuid()], []);
}
echo "Isolated pagination, session, navigation and feedback fixtures available.\n";
