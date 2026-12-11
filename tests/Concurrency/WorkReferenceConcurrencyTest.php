<?php

namespace Tests\Concurrency;

use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;
use Tests\TestCase;

/** Spec 02 section 11: the short display reference is unique when several people submit in the same second. */
class WorkReferenceConcurrencyTest extends TestCase
{
    use DatabaseMigrations;

    /** @param list<array{kind: string, record_id: int, at: string}> $values */
    private function issueTogether(array $values): array
    {
        if (config('database.connections.pgsql.database') !== 'ut_portal_test') {
            throw new \RuntimeException('QA database required.');
        }
        $base = storage_path('framework/testing/parallel-'.Str::uuid());
        @mkdir(dirname($base), 0777, true);
        $processes = [];
        foreach ($values as $i => $data) {
            file_put_contents($base.'.data-'.$i, json_encode($data));
            $p = new Process([PHP_BINARY, base_path('tests/Support/work-reference-worker.php'), $base.'.data-'.$i, $base, (string) $i], base_path(), ['APP_ENV' => 'testing', 'DB_DATABASE' => 'ut_portal_test']);
            $p->setTimeout(40);
            $p->start();
            $processes[] = $p;
        }
        $deadline = microtime(true) + 20;
        while (count(glob($base.'.ready-*')) < count($values)) {
            if (microtime(true) > $deadline) {
                foreach ($processes as $p) {
                    $p->stop();
                }
                $this->fail('Workers not ready.');
            }
            usleep(10000);
        }
        file_put_contents($base, 'go');
        $result = [];
        foreach ($processes as $p) {
            $p->wait();
            $this->assertSame(0, $p->getExitCode(), $p->getErrorOutput());
            $result[] = trim($p->getOutput());
        }
        foreach (glob($base.'*') as $file) {
            unlink($file);
        }

        return $result;
    }

    public function test_six_simultaneous_submissions_get_six_different_numbers_in_one_month(): void
    {
        $at = '2026-12-11 03:00:00+00';
        $numbers = $this->issueTogether(array_map(fn ($id) => ['kind' => 'tiket-it', 'record_id' => $id, 'at' => $at], range(101, 106)));
        sort($numbers);
        $this->assertSame(['TK-2612-0001', 'TK-2612-0002', 'TK-2612-0003', 'TK-2612-0004', 'TK-2612-0005', 'TK-2612-0006'], $numbers);
    }

    public function test_the_same_record_asking_twice_at_once_keeps_one_number(): void
    {
        $numbers = $this->issueTogether([['kind' => 'surat-tugas', 'record_id' => 7, 'at' => '2026-12-11 03:00:00+00'], ['kind' => 'surat-tugas', 'record_id' => 7, 'at' => '2026-12-11 03:00:00+00']]);
        $this->assertSame($numbers[0], $numbers[1]);
        $this->assertSame('ST-2612-0001', $numbers[0]);
    }

    public function test_each_type_and_month_has_its_own_counter(): void
    {
        $numbers = $this->issueTogether([
            ['kind' => 'tiket-it', 'record_id' => 1, 'at' => '2026-12-11 03:00:00+00'],
            ['kind' => 'temuan', 'record_id' => 1, 'at' => '2026-12-11 03:00:00+00'],
            ['kind' => 'tiket-it', 'record_id' => 2, 'at' => '2027-01-02 03:00:00+00'],
        ]);
        $this->assertSame(['TK-2612-0001', 'TM-2612-0001', 'TK-2701-0001'], $numbers);
    }

    public function test_the_month_follows_the_wib_calendar_not_utc(): void
    {
        // 17:30 UTC on 31 December is already 1 January 00:30 WIB.
        $numbers = $this->issueTogether([['kind' => 'klaim-aset', 'record_id' => 3, 'at' => '2026-12-31 17:30:00+00']]);
        $this->assertSame(['AS-2701-0001'], $numbers);
    }
}
