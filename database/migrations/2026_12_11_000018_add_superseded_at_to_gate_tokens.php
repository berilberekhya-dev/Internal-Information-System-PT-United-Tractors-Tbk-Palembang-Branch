<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// DEC-079: a gate proof replaced by a newer one is told apart from one that simply ran out, so the officer can tell the driver why.
// Nothing about who may get a proof or what a proof allows changes.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('gate_tokens', fn (Blueprint $t) => $t->timestampTz('superseded_at')->nullable());
    }

    public function down(): void
    {
        Schema::table('gate_tokens', fn (Blueprint $t) => $t->dropColumn('superseded_at'));
    }
};
