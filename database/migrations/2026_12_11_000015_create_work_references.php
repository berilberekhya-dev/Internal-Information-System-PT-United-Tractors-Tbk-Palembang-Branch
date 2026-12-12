<?php

use App\Services\WorkReference;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// Short display references such as TK-2612-0318 (spec 02, DEC-074): one counter per type and month, issued under the same
// row lock pattern as letter numbers. Existing records get theirs in creation order; nothing else about them changes.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('work_ref_counters', function (Blueprint $t) {
            $t->string('kind', 24);
            $t->string('period', 4);
            $t->unsignedInteger('last')->default(0);
            $t->primary(['kind', 'period']);
        });
        Schema::create('work_refs', function (Blueprint $t) {
            $t->id();
            $t->string('kind', 24);
            $t->unsignedBigInteger('record_id');
            $t->string('nomor', 24)->unique();
            $t->timestampTz('created_at')->useCurrent();
            $t->unique(['kind', 'record_id']);
        });
        $sources = [
            ['tiket-it', 'case_records', fn ($q) => $q->where('kind', 'it'), 'created_at'],
            ['temuan', 'case_records', fn ($q) => $q->where('kind', 'finding'), 'created_at'],
            ['pinjam-kendaraan', 'vehicle_requests', null, 'created_at'],
            ['klaim-aset', 'asset_claims', null, 'created_at'],
            ['feedback', 'feedback_reports', null, 'created_at'],
            ['nomor-surat', 'letters', null, 'created_at'],
        ];
        if (Schema::hasTable('st_requests')) {
            $sources[] = ['surat-tugas', 'st_requests', null, 'submitted_at'];
        }
        foreach ($sources as [$kind, $table, $filter, $clock]) {
            $query = DB::table($table)->orderBy($clock)->orderBy('id');
            if ($filter) {
                $filter($query);
            }
            $query->each(fn ($row) => WorkReference::issue($kind, $row->id, Carbon::parse($row->{$clock})));
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('work_refs');
        Schema::dropIfExists('work_ref_counters');
    }
};
