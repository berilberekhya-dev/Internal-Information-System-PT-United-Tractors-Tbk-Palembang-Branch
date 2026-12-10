<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vehicle_requests', fn (Blueprint $t) => $t->json('inspection_metadata')->nullable());
    }

    public function down(): void
    {
        Schema::table('vehicle_requests', fn (Blueprint $t) => $t->dropColumn('inspection_metadata'));
    }
};
