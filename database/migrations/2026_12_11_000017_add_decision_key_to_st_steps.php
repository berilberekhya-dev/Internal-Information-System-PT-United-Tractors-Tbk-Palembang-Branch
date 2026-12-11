<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// DEC-076: one decision has one key. The page sends the same key again when a decision was sent but the answer never arrived, and the
// server answers "already recorded" instead of "this step was already decided". Nothing about who may decide or what a decision does changes.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('st_steps', fn (Blueprint $t) => $t->uuid('decision_key')->nullable()->unique());
    }

    public function down(): void
    {
        Schema::table('st_steps', fn (Blueprint $t) => $t->dropColumn('decision_key'));
    }
};
