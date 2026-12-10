<?php

namespace Tests\Concurrency;

use App\Models\AuditEvent;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Services\VehicleService;
use App\Support\InspectionCatalog;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class ApprovalConcurrencyTest extends TestCase
{
    use DatabaseMigrations;

    protected function setUp(): void
    {
        parent::setUp();
        if (config('database.connections.pgsql.database') !== 'ut_portal_test') {
            throw new \RuntimeException('DB tes harus terpisah.');
        }Queue::fake();
        Storage::fake('local');
    }

    private function submit(User $u, Vehicle $v): VehicleRequest
    {
        $answers = [];
        foreach (InspectionCatalog::fields('full', $v) as $f) {
            $answers[$f['key']] = $f['optional'] ? 'na' : 'ok';
        }

        return app(VehicleService::class)->submit($u, ['vehicle_id' => $v->id, 'submission_key' => Str::uuid()->toString(), 'purpose' => 'Concurrency test', 'snapshot_version' => $v->version, 'inspection_kind' => 'full', 'inspection_metadata' => ['odometer' => 1000, 'last_service_odometer' => 500, 'notes' => 'Data contoh/pengujian'], 'answers' => $answers, 'fitness' => ['rest' => 'gt6', 'healthy' => true, 'driver_ready' => true, 'no_drowsy_medication' => true, 'no_concentration_issue' => true], 'conclusion' => 'fit', 'consent' => ['unit' => true, 'fitness' => true, 'risk' => true]], [UploadedFile::fake()->image('test.jpg')]);
    }

    private function runTogether(User $actor, array $requests): array
    {
        $barrier = storage_path('framework/testing/barrier-'.Str::uuid());
        @mkdir(dirname($barrier), 0777, true);
        $processes = [];
        foreach ($requests as $slot => $id) {
            $p = new Process([PHP_BINARY, base_path('tests/Support/approve-worker.php'), (string) $actor->id, (string) $id, $barrier, (string) $slot], base_path(), ['APP_ENV' => 'testing', 'DB_DATABASE' => 'ut_portal_test']);
            $p->setTimeout(20);
            $p->start();
            $processes[] = $p;
        }
        $deadline = microtime(true) + 10;
        while (! is_file($barrier.'.ready-0') || ! is_file($barrier.'.ready-1')) {
            if (microtime(true) > $deadline) {
                foreach ($processes as $p) {
                    $p->stop();
                }$this->fail('Worker belum siap.');
            }usleep(10000);
        }
        file_put_contents($barrier, 'go');
        $outputs = [];
        foreach ($processes as $p) {
            $p->wait();
            $this->assertSame(0, $p->getExitCode(), $p->getErrorOutput());
            $outputs[] = $p->getOutput();
        }
        foreach ([$barrier, $barrier.'.ready-0', $barrier.'.ready-1'] as $f) {
            @unlink($f);
        }

        return $outputs;
    }

    public function test_competing_approvals_have_one_winner_and_preserve_history(): void
    {
        $a = User::factory()->create(['role_code' => 'ADH', 'department' => 'ADM']);
        $v = Vehicle::create(['plate' => 'CONCURRENT', 'name' => 'Test', 'kind' => 'shared', 'approver_id' => $a->id, 'optional_equipment' => []]);
        $r1 = $this->submit(User::factory()->create(), $v);
        $r2 = $this->submit(User::factory()->create(), $v);
        $out = $this->runTogether($a, [$r1->id, $r2->id]);
        sort($out);
        $this->assertSame(['approved', 'stale'], $out);
        $this->assertSame(1, VehicleRequest::where('status', 'approved')->count());
        $this->assertSame(1, VehicleRequest::where('status', 'stale')->count());
        $winner = VehicleRequest::where('status', 'approved')->first();
        $this->assertSame($winner->user_id, $v->fresh()->current_borrower_id);
        $this->assertSame(1, AuditEvent::where('action', 'vehicle.approved')->count());
    }

    public function test_simultaneous_duplicate_clicks_create_one_decision(): void
    {
        $a = User::factory()->create(['role_code' => 'ADH', 'department' => 'ADM']);
        $v = Vehicle::create(['plate' => 'DUPLICATE', 'name' => 'Test', 'kind' => 'shared', 'approver_id' => $a->id, 'optional_equipment' => []]);
        $r = $this->submit(User::factory()->create(), $v);
        $this->assertSame(['approved', 'approved'], $this->runTogether($a, [$r->id, $r->id]));
        $this->assertSame(1, AuditEvent::where('action', 'vehicle.approved')->count());
        $this->assertSame(1, $v->fresh()->version);
    }
}
