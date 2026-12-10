<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('letters', function (Blueprint $t) {
            $t->string('applicant_name', 200)->nullable();
            $t->string('department', 20)->nullable();
            $t->string('letter_type', 10)->nullable();
            $t->integer('number_year')->nullable();
            $t->bigInteger('sequence')->nullable();
            $t->boolean('automatic_number')->default(false);
            $t->uuid('submission_key')->nullable();
            $t->string('submission_hash', 64)->nullable();
            $t->unique(['number_year', 'sequence']);
            $t->unique(['created_by', 'submission_key']);
        });
        Schema::create('letter_counters', function (Blueprint $t) {
            $t->integer('year')->primary();
            $t->bigInteger('last_number')->default(0);
        });
        // Reserve recognizable old ordinals across types, without rewriting old rows.
        DB::table('letters')->orderBy('id')->each(function ($letter) {
            if (preg_match('~^[^/]+/(\d+)/1300-A/(\d{4})$~i', $letter->normalized_number, $m)) {
                DB::statement('INSERT INTO letter_counters (year, last_number) VALUES (?, ?) ON CONFLICT (year) DO UPDATE SET last_number = GREATEST(letter_counters.last_number, EXCLUDED.last_number)', [(int) $m[2], (int) $m[1]]);
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('letter_counters');
        Schema::table('letters', function (Blueprint $t) {
            $t->dropUnique(['number_year', 'sequence']);
            $t->dropUnique(['created_by', 'submission_key']);
            $t->dropColumn(['applicant_name', 'department', 'letter_type', 'number_year', 'sequence', 'automatic_number', 'submission_key', 'submission_hash']);
        });
    }
};
