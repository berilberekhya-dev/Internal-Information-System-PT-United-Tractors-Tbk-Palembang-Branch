<?php

namespace Tests\Concurrency;

use App\Models\StPerson;
use App\Models\StRequest;
use App\Models\User;
use App\Services\St\Directory;
use App\Services\St\Workflow;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class StConcurrencyTest extends TestCase
{
    use DatabaseMigrations;

    private function race(array $data): array
    {
        $this->assertSame('ut_portal_test', config('database.connections.pgsql.database'));
        $base = sys_get_temp_dir().DIRECTORY_SEPARATOR.'st-race-'.Str::uuid();
        file_put_contents($base.'.json', json_encode($data, JSON_THROW_ON_ERROR));
        $workers = [];
        try {
            for ($i = 0; $i < 2; $i++) {
                $worker = new Process([PHP_BINARY, base_path('tests/Support/st-worker.php'), $base, (string) $i], base_path(), ['APP_ENV' => 'testing', 'DB_DATABASE' => 'ut_portal_test']);
                $worker->setTimeout(45);
                $worker->start();
                $workers[] = $worker;
            }
            $end = microtime(true) + 30;
            while (! is_file($base.'.ready0') || ! is_file($base.'.ready1')) {
                if (microtime(true) > $end) {
                    $this->fail('Proses uji belum siap.');
                }
                usleep(25000);
            }
            file_put_contents($base, 'go');

            return array_map(function ($w) {
                $w->wait();
                $this->assertSame(0, $w->getExitCode(), $w->getErrorOutput());

                return trim($w->getOutput());
            }, $workers);
        } finally {
            foreach ($workers as $w) {
                if ($w->isRunning()) {
                    $w->stop();
                }
            }
            foreach (glob($base.'*') as $f) {
                unlink($f);
            }
        }
    }

    public function test_two_workers_create_one_request_one_decision_and_one_reminder(): void
    {
        foreach (['ADH', 'CASHIER'] as $role) {
            $users[$role] = $u = User::factory()->create(['role_code' => $role]);
            StPerson::create(['user_id' => $u->id, 'name' => $u->name, 'email' => $role.'@example.test', 'nrp' => $u->employee_id, 'branch' => 'QA', 'department' => 'ADM', 'duty' => $role]);
        }
        $p = StPerson::create(['name' => 'Pemohon QA', 'email' => 'qa@example.test', 'nrp' => 'QA-P', 'branch' => 'QA', 'department' => 'ADM', 'classification' => 'Staff Adm']);
        DB::table('st_reporting')->insert(['person_id' => $p->id, 'role' => 'ADH', 'user_id' => $users['ADH']->id]);
        $at = '2026-11-23T08:00:00+07:00';
        $form = ['submission_key' => (string) Str::uuid(), 'route_token' => Workflow::fingerprint(Directory::route($p)),
            'departure' => '2026-11-25', 'return_date' => '2026-11-26', 'destination' => 'Lokasi uji', 'purpose' => 'Inspeksi', 'advance' => 0, 'rough' => false, 'expenses' => []];
        $this->assertSame(['ok', 'ok'], $this->race(['action' => 'submit', 'at' => $at, 'owner' => $p->id, 'data' => $form]));
        $st = StRequest::sole();
        $this->assertEqualsCanonicalizing(['ok', '409'], $this->race(['action' => 'decide', 'at' => $at, 'user' => $users['ADH']->id, 'step' => $st->steps()->first()->id, 'id' => $st->id]));
        $this->assertSame(['ok', 'ok'], $this->race(['action' => 'tick', 'at' => '2026-11-23T11:00:00+07:00']));
        $this->assertDatabaseCount('st_requests', 1);
        $this->assertDatabaseCount('portal_notifications', 4);
        $this->assertSame(1, DB::table('st_deliveries')->where('kind', 'reminder')->count());
    }
}
