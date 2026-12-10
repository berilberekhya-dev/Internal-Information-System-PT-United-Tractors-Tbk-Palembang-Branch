<?php

namespace Tests\Concurrency;

use App\Models\CaseRecord;
use App\Models\PortalDraft;
use App\Models\Team;
use App\Models\User;
use App\Services\DraftService;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class DraftConcurrencyTest extends TestCase
{
    use DatabaseMigrations;

    private function together(User $u, int $draft, string $mode): array
    {
        if (config('database.connections.pgsql.database') !== 'ut_portal_test') {
            throw new \RuntimeException('Dedicated test DB only.');
        }
        $barrier = storage_path('framework/testing/draft-barrier-'.Str::uuid());
        @mkdir(dirname($barrier), 0777, true);
        $processes = [];
        foreach ([0, 1] as $slot) {
            $p = new Process([PHP_BINARY, base_path('tests/Support/draft-worker.php'), (string) $u->id, (string) $draft, $mode, $barrier, (string) $slot], base_path(), ['APP_ENV' => 'testing', 'DB_DATABASE' => 'ut_portal_test']);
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

    public function test_same_revision_has_one_winner(): void
    {
        $u = User::factory()->create();
        $d = app(DraftService::class)->create($u, 'it', null, ['title' => 'Initial']);
        $out = $this->together($u, $d->id, 'update');
        sort($out);
        $this->assertSame(['conflict', 'saved'], $out);
        $this->assertSame(2, $d->fresh()->revision);
    }

    public function test_concurrent_creation_never_exceeds_ten_active_drafts(): void
    {
        $u = User::factory()->create();
        for ($i = 0; $i < 9; $i++) {
            app(DraftService::class)->create($u, 'it', null, ['title' => 'Existing '.$i]);
        }$out = $this->together($u, 0, 'limit');
        sort($out);
        $this->assertSame(['created', 'limited'], $out);
        $this->assertSame(10, PortalDraft::where('state', 'active')->count());
    }

    public function test_concurrent_consumption_creates_one_case_and_one_result(): void
    {
        $u = User::factory()->create();
        Team::create(['name' => 'IT Support', 'code' => 'IT']);
        $d = app(DraftService::class)->create($u, 'it', null, ['title' => 'Concurrent report']);
        $out = $this->together($u, $d->id, 'consume');
        $this->assertSame($out[0], $out[1]);
        $this->assertSame(1, CaseRecord::count());
        $this->assertSame('submitted', $d->fresh()->state);
    }
}
