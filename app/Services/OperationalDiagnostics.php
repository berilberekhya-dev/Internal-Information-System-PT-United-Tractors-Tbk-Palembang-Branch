<?php

namespace App\Services;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

class OperationalDiagnostics
{
    public function report(): array
    {
        $checks = [];
        try {
            DB::select('select 1');
            $checks['database'] = ['ok' => true];
        } catch (Throwable) {
            return ['status' => 'degraded', 'checked_at' => now()->toIso8601String(), 'checks' => ['database' => ['ok' => false, 'message' => 'Database unavailable']]];
        }
        $root = Storage::disk('local')->path('');
        $checks['storage'] = ['ok' => is_dir($root) && is_writable($root), 'message' => 'Private storage must be writable'];
        $free = @disk_free_space($root);
        $checks['disk'] = ['ok' => $free !== false && $free >= config('portal.minimum_free_bytes', 268435456), 'free_bytes' => $free === false ? null : (int) $free];
        foreach (['scheduler', 'worker'] as $name) {
            try {
                $value = DB::table('operational_heartbeats')->where('name', $name)->value('seen_at');
                $age = $value ? max(0, CarbonImmutable::parse($value)->diffInSeconds(now(), false)) : null;
                $checks[$name] = ['ok' => $age !== null && $age <= 180, 'age_seconds' => $age, 'message' => 'Heartbeat must be within 180 seconds'];
            } catch (Throwable) {
                $checks[$name] = ['ok' => false, 'message' => 'Heartbeat table unavailable; verify migration'];
            }
        }
        $failed = DB::table('failed_jobs')->count();
        $checks['failed_jobs'] = ['ok' => $failed === 0, 'count' => $failed];
        $outbox = DB::table('notification_outboxes')->whereNull('published_at');
        $oldest = (clone $outbox)->min('created_at');
        $age = $oldest ? max(0, CarbonImmutable::parse($oldest)->diffInSeconds(now(), false)) : 0;
        $checks['outbox'] = ['ok' => $age <= 120, 'pending' => $outbox->count(), 'oldest_age_seconds' => $age];
        $path = config('portal.backup_status_path');
        $metadata = is_file($path) ? json_decode(file_get_contents($path), true) : null;
        try {
            $timestamp = $metadata['verified_at'] ?? $metadata['completed_at'] ?? null;
            $age = $timestamp ? CarbonImmutable::parse($timestamp)->diffInSeconds(now(), false) : null;
        } catch (Throwable) {
            $age = null;
        }
        $checks['backup'] = ['ok' => in_array($metadata['status'] ?? null, ['completed', 'verified'], true) && $age !== null && $age >= -5 && $age <= 86400, 'verified_at' => $metadata['verified_at'] ?? null, 'completed_at' => $metadata['completed_at'] ?? null, 'age_seconds' => $age, 'message' => 'Requires a successful backup within 24 hours; restore verification remains separate'];

        return ['status' => collect($checks)->every(fn ($c) => $c['ok']) ? 'ok' : 'degraded', 'checked_at' => now()->toIso8601String(), 'checks' => $checks];
    }
}
