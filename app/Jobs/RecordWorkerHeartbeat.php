<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;

class RecordWorkerHeartbeat implements ShouldQueue
{
    use Queueable;

    public function handle(): void
    {
        DB::table('operational_heartbeats')->updateOrInsert(['name' => 'worker'], ['seen_at' => now()]);
    }
}
