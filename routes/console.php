<?php

use App\Jobs\RecordWorkerHeartbeat;
use App\Services\DraftService;
use App\Services\EventService;
use App\Services\FixtureRefreshService;
use App\Services\GuestNotices;
use App\Services\NotificationEmailService;
use App\Services\OperationalDiagnostics;
use App\Services\St\Notices;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schedule;
use Illuminate\Support\Facades\Schema;

Artisan::command('portal:heartbeat', function () {
    DB::table('operational_heartbeats')->updateOrInsert(['name' => 'scheduler'], ['seen_at' => now()]);
    RecordWorkerHeartbeat::dispatch();
});
Artisan::command('portal:st-reminders', function (Notices $notices) {
    $notices->tick();
});
Schedule::command('portal:st-reminders')->everyMinute()->when(fn () => Schema::hasTable('st_streams'))->withoutOverlapping(5);

Schedule::command('portal:heartbeat')->everyMinute()->withoutOverlapping();

Artisan::command('portal:diagnose {--json}', function (OperationalDiagnostics $diagnostics) {
    $report = $diagnostics->report();
    if ($this->option('json')) {
        $this->line(json_encode($report, JSON_UNESCAPED_SLASHES));
    } else {
        $this->info('Portal: '.$report['status']);
        foreach ($report['checks'] as $name => $check) {
            $this->line($name.': '.($check['ok'] ? 'OK' : 'ACTION REQUIRED').' '.($check['message'] ?? ''));
        }
    }

    return $report['status'] === 'ok' ? 0 : 1;
});

Artisan::command('portal:publish-notifications', function (EventService $service) {
    $this->info('Published '.$service->publishPending().' outbox events.');
});
Schedule::command('portal:publish-notifications')->everyMinute()->withoutOverlapping();
Artisan::command('portal:deliver-email', function (NotificationEmailService $service) {
    $this->info('Processed '.$service->pending().' email deliveries.');
});
Schedule::command('portal:deliver-email')->everyMinute()->withoutOverlapping();
Schedule::command('queue:prune-failed --hours=720')->daily();
Artisan::command('portal:demo', function () {
    if (! app()->environment('local') || ! config('portal.demo')) {
        $this->error('Demo seed hanya untuk local dengan PORTAL_DEMO_MODE=true.');

        return 1;
    }
    if (! env('DEMO_PASSWORD')) {
        $this->error('Tetapkan DEMO_PASSWORD di environment lokal.');

        return 1;
    }
    $this->call('db:seed', ['--class' => 'DemoSeeder']);

    return 0;
});

Artisan::command('portal:refresh-fixtures {--apply} {--backup=}', function (FixtureRefreshService $service) {
    if ($this->option('apply')) {
        $backup = realpath((string) $this->option('backup'));
        $runtime = realpath(base_path('.runtime'));
        if (! $backup || ! $runtime || ! str_starts_with(strtolower($backup), strtolower($runtime).DIRECTORY_SEPARATOR)
            || ! is_file($backup.DIRECTORY_SEPARATOR.'database.enc') || ! is_file($backup.DIRECTORY_SEPARATOR.'manifest.json')
            || ! is_file($backup.DIRECTORY_SEPARATOR.'key.bin')) {
            $this->error('Applying fixture updates requires a project-local encrypted safety backup.');

            return 1;
        }
        $manifest = json_decode(file_get_contents($backup.DIRECTORY_SEPARATOR.'manifest.json'), true, 512, JSON_THROW_ON_ERROR);
        if (($manifest['database'] ?? null) !== config('database.connections.pgsql.database')
            || ! hash_equals($manifest['archive_sha256'] ?? '', hash_file('sha256', $backup.DIRECTORY_SEPARATOR.'database.enc'))) {
            $this->error('Backup database/checksum mismatch.');

            return 1;
        }
    }
    $changes = $service->refresh((bool) $this->option('apply'));
    $this->info(($this->option('apply') ? 'Updated ' : 'Dry run: ').count($changes).' recognized fixture records.');

    return 0;
});

Artisan::command('portal:expire-drafts', function (DraftService $service) {
    $this->info('Expired '.$service->expire().' drafts.');
});
Schedule::command('portal:expire-drafts')->hourly()->withoutOverlapping();

Schedule::call(fn () => app(GuestNotices::class)->sendPending())->name('portal-public-email')->everyMinute()->withoutOverlapping();
