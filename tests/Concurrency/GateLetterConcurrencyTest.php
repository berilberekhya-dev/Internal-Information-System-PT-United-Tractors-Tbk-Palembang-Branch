<?php

namespace Tests\Concurrency;

use App\Models\GateDevice;
use App\Models\GateEvent;
use App\Models\GateGuard;
use App\Models\GateShift;
use App\Models\Letter;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleRequest;
use App\Services\GateService;
use App\Support\InspectionCatalog;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class GateLetterConcurrencyTest extends TestCase
{
    use DatabaseMigrations;

    private function runTogether(array $values): array
    {
        if (config('database.connections.pgsql.database') !== 'ut_portal_test') {
            throw new \RuntimeException('QA database required.');
        }
        $base = storage_path('framework/testing/parallel-'.Str::uuid());
        @mkdir(dirname($base), 0777, true);
        $processes = [];
        foreach ($values as $i => $data) {
            file_put_contents($base.'.data-'.$i, json_encode($data));
            $p = new Process([PHP_BINARY, base_path('tests/Support/gate-letter-worker.php'), $base.'.data-'.$i, $base, (string) $i], base_path(), ['APP_ENV' => 'testing', 'DB_DATABASE' => 'ut_portal_test']);
            $p->setTimeout(25);
            $p->start();
            $processes[] = $p;
        }
        $deadline = microtime(true) + 15;
        while (! is_file($base.'.ready-0') || ! is_file($base.'.ready-1')) {
            if (microtime(true) > $deadline) {
                foreach ($processes as $p) {
                    $p->stop();
                }$this->fail('Workers not ready.');
            }usleep(10000);
        }
        file_put_contents($base, 'go');
        $result = [];
        foreach ($processes as $p) {
            $p->wait();
            $this->assertSame(0, $p->getExitCode(), $p->getErrorOutput());
            $result[] = $p->getOutput();
        }
        foreach (glob($base.'*') as $file) {
            unlink($file);
        }

        return $result;
    }

    private function fixture(): array
    {
        $u = User::factory()->create();
        $a = User::factory()->create();
        $v = Vehicle::create(['plate' => 'BG QA', 'name' => 'QA', 'kind' => 'shared', 'approver_id' => $a->id, 'optional_equipment' => [], 'gate_position' => 'inside', 'valid_p2h_on' => InspectionCatalog::day()]);
        $r = VehicleRequest::create(['vehicle_id' => $v->id, 'user_id' => $u->id, 'submission_key' => Str::uuid(), 'purpose' => 'QA', 'inspection_kind' => 'full', 'inspection_on' => InspectionCatalog::day(), 'snapshot_version' => 0, 'answers' => [], 'fitness' => [], 'conclusion' => 'fit', 'consent' => [], 'status' => 'approved', 'decided_by' => $a->id, 'decided_at' => now()]);
        $v->update(['current_request_id' => $r->id, 'current_borrower_id' => $u->id]);
        $proof = app(GateService::class)->issue($u, $r);
        $sessions = [];
        foreach ([0, 1] as $i) {
            $d = GateDevice::create(['name' => 'QA '.$i, 'token_hash' => hash('sha256', 'qa-device-'.$i), 'paired_at' => now()]);
            $g = GateGuard::create(['name' => 'Guard '.$i, 'pin_hash' => Hash::make('837194')]);
            GateShift::create(['gate_device_id' => $d->id, 'gate_guard_id' => $g->id, 'token_hash' => hash('sha256', 'qa-shift-'.$i), 'expires_at' => now()->addHours(12), 'last_action_at' => now()]);
            $sessions[] = ['gate_device_token' => 'qa-device-'.$i, 'gate_shift_token' => 'qa-shift-'.$i];
        }

        return [$v, $proof, $sessions];
    }

    public function test_two_guards_cannot_depart_same_vehicle_or_consume_same_token_twice(): void
    {
        [$v,$proof,$sessions] = $this->fixture();
        $values = [];
        foreach ($sessions as $session) {
            $values[] = ['mode' => 'gate', 'session' => $session, 'payload' => ['vehicle_id' => $v->id, 'version' => 0, 'submission_key' => Str::uuid(), 'action' => 'exit', 'code' => $proof['code'], 'identity_confirmed' => true, 'plate_confirmed' => true]];
        }
        $out = $this->runTogether($values);
        $this->assertSame(1, count(array_filter($out, fn ($s) => str_starts_with($s, 'accepted:'))));
        $this->assertContains('denied', $out);
        $this->assertSame(1, GateEvent::where('action', 'exit')->where('result', 'accepted')->count());
        $this->assertSame('outside', $v->fresh()->gate_position);
    }

    public function test_same_request_retry_returns_original_crossing_once(): void
    {
        [$v,$proof,$sessions] = $this->fixture();
        $data = ['mode' => 'gate', 'session' => $sessions[0], 'payload' => ['vehicle_id' => $v->id, 'version' => 0, 'submission_key' => Str::uuid(), 'action' => 'exit', 'code' => $proof['code'], 'identity_confirmed' => true, 'plate_confirmed' => true]];
        $out = $this->runTogether([$data, $data]);
        $this->assertSame($out[0], $out[1]);
        $this->assertSame(1, GateEvent::where('action', 'exit')->count());
    }

    public function test_concurrent_identical_letter_number_has_one_record_and_history(): void
    {
        $u = User::factory()->create(['capabilities' => ['manage_letters']]);
        $data = ['mode' => 'letter', 'user_id' => $u->id, 'payload' => ['applicant_name' => 'QA', 'department' => 'ADM', 'letter_type' => 'LUT', 'submission_key' => (string) Str::uuid(), 'on' => InspectionCatalog::day(), 'subject' => 'QA letter', 'recipient' => 'QA recipient']];
        $out = $this->runTogether([$data, $data]);
        sort($out);
        $this->assertSame(['saved', 'saved'], $out);
        $this->assertSame(1, Letter::count());
        $this->assertSame(1, Letter::first()->events()->count());
    }

    public function test_two_owners_share_a_locked_annual_sequence(): void
    {
        $a = User::factory()->create();
        $b = User::factory()->create();
        $payload = ['applicant_name' => 'QA', 'department' => 'ADM', 'letter_type' => 'LUT', 'submission_key' => (string) Str::uuid(), 'on' => '2027-01-01', 'subject' => 'QA concurrent', 'recipient' => 'QA'];
        $out = $this->runTogether([['mode' => 'letter', 'user_id' => $a->id, 'payload' => $payload], ['mode' => 'letter', 'user_id' => $b->id, 'payload' => [...$payload, 'letter_type' => 'MEMO']]]);
        $this->assertSame(['saved', 'saved'], $out);
        $this->assertSame([1, 2], Letter::orderBy('sequence')->pluck('sequence')->all());
        $this->assertSame(2, Letter::count());
    }
}
