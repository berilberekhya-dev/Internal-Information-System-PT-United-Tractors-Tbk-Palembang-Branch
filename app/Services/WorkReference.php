<?php

namespace App\Services;

use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

/**
 * The short display reference of a work item, for example TK-2612-0318: type, year and month in WIB, and a number that
 * restarts each month. It is issued once when the record is created (model "created" events call issue() inside the
 * creating transaction) and never changes. The counter row is locked the way letter numbers lock theirs, so two people
 * submitting at once never get the same number.
 */
final class WorkReference
{
    public const PREFIXES = ['tiket-it' => 'TK', 'temuan' => 'TM', 'pinjam-kendaraan' => 'KD', 'surat-tugas' => 'ST', 'nomor-surat' => 'NS', 'klaim-aset' => 'AS', 'feedback' => 'FB'];

    public static function issue(string $kind, int $recordId, CarbonInterface $at): string
    {
        return DB::transaction(function () use ($kind, $recordId, $at) {
            $existing = DB::table('work_refs')->where('kind', $kind)->where('record_id', $recordId)->value('nomor');
            if ($existing) {
                return $existing;
            }
            $period = $at->copy()->setTimezone('Asia/Jakarta')->format('ym');
            DB::table('work_ref_counters')->insertOrIgnore(['kind' => $kind, 'period' => $period, 'last' => 0]);
            $last = DB::table('work_ref_counters')->where('kind', $kind)->where('period', $period)->lockForUpdate()->value('last');
            // Another process may have numbered this record while this one waited for the lock; ask again now that the lock is ours.
            $existing = DB::table('work_refs')->where('kind', $kind)->where('record_id', $recordId)->value('nomor');
            if ($existing) {
                return $existing;
            }
            $next = $last + 1;
            DB::table('work_ref_counters')->where('kind', $kind)->where('period', $period)->update(['last' => $next]);
            $nomor = self::PREFIXES[$kind].'-'.$period.'-'.str_pad((string) $next, 4, '0', STR_PAD_LEFT);
            DB::table('work_refs')->insert(['kind' => $kind, 'record_id' => $recordId, 'nomor' => $nomor, 'created_at' => now()]);

            return $nomor;
        });
    }

    public static function for(string $kind, int $recordId): ?string
    {
        return DB::table('work_refs')->where('kind', $kind)->where('record_id', $recordId)->value('nomor');
    }

    /**
     * The numbers of several items at once, for lists.
     *
     * @param  list<array{kind: string, record_id: int}>  $items
     * @return array<string, string> "kind:id" => nomor
     */
    public static function forMany(array $items): array
    {
        $byKind = [];
        foreach ($items as $item) {
            $byKind[$item['kind']][] = $item['record_id'];
        }
        if (! $byKind) {
            return [];
        }
        $rows = DB::table('work_refs')->where(function ($q) use ($byKind) {
            foreach ($byKind as $kind => $ids) {
                $q->orWhere(fn ($x) => $x->where('kind', $kind)->whereIn('record_id', array_unique($ids)));
            }
        })->get(['kind', 'record_id', 'nomor']);

        return $rows->mapWithKeys(fn ($row) => [$row->kind.':'.$row->record_id => $row->nomor])->all();
    }

    /** @return array{kind: string, record_id: int}|null */
    public static function resolve(string $nomor): ?array
    {
        $row = DB::table('work_refs')->where('nomor', strtoupper($nomor))->first(['kind', 'record_id']);

        return $row ? ['kind' => $row->kind, 'record_id' => (int) $row->record_id] : null;
    }
}
