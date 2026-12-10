<?php

namespace Tests\Concurrency;

use App\Models\FeedbackEvent;
use App\Models\FeedbackReport;
use App\Models\User;
use App\Services\FeedbackService;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class FeedbackConcurrencyTest extends TestCase
{
    use DatabaseMigrations;

    private function together(User $u, int $draft, string $mode): array
    {
        if (config('database.connections.pgsql.database') !== 'ut_portal_test') {
            throw new \RuntimeException('Dedicated test DB only.');
        }
        $barrier = storage_path('framework/testing/feedback-barrier-'.Str::uuid());
        @mkdir(dirname($barrier), 0777, true);
        $processes = [];
        foreach ([0, 1] as $slot) {
            $p = new Process([PHP_BINARY, base_path('tests/Support/feedback-worker.php'), (string) $u->id, (string) $draft, $mode, $barrier, (string) $slot], base_path(), ['APP_ENV' => 'testing', 'DB_DATABASE' => 'ut_portal_test']);
            $p->setTimeout(20);
            $p->start();
            $processes[] = $p;
        }
        $deadline = microtime(true) + 10;
        while (! is_file($barrier.'.ready-0') || ! is_file($barrier.'.ready-1')) {
            if (microtime(true) > $deadline) {
                foreach ($processes as $p) {
                    $p->stop();
                }$this->fail('Draft workers did not become ready.');
            }usleep(10000);
        }file_put_contents($barrier, 'go');
        $out = [];
        foreach ($processes as $p) {
            $p->wait();
            $this->assertSame(0, $p->getExitCode(), $p->getErrorOutput());
            $out[] = $p->getOutput();
        }foreach ([$barrier, $barrier.'.ready-0', $barrier.'.ready-1'] as $file) {
            @unlink($file);
        }

        return $out;
    }

    public function test_concurrent_feedback_submission_has_one_record_and_history(): void
    {
        $u = User::factory()->create();
        $out = $this->together($u, 0, 'create');
        $this->assertSame($out[0], $out[1]);
        $this->assertSame(1, FeedbackReport::count());
        $this->assertSame(1, FeedbackEvent::count());
    }

    public function test_concurrent_status_updates_have_one_winner(): void
    {
        $u = User::factory()->create(['role_code' => 'DEVELOPER']);
        $f = app(FeedbackService::class)->create($u, ['type' => 'idea', 'title' => 'Concurrent test', 'description' => 'Concurrent feedback', 'page' => '/home', 'submission_key' => (string) Str::uuid()], []);
        $out = $this->together($u, $f->id, 'status');
        sort($out);
        $this->assertSame(['conflict', 'saved'], $out);
        $this->assertSame(2, $f->fresh()->revision);
        $this->assertSame(1, $f->events()->where('action', 'status_changed')->count());
    }
}
