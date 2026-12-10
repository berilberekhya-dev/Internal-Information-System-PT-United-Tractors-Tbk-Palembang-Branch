<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('operational_heartbeats', function (Blueprint $t) {
            $t->string('name')->primary();
            $t->timestampTz('seen_at');
        });
        Schema::table('case_records', function (Blueprint $t) {
            $t->index(['pic_id', 'status', 'stage']);
            $t->index(['reporter_id', 'status']);
            $t->index(['team_id', 'status', 'created_at']);
        });
        Schema::table('vehicle_requests', fn (Blueprint $t) => $t->index(['status', 'created_at']));
        Schema::table('portal_notifications', fn (Blueprint $t) => $t->index(['user_id', 'read_at', 'id']));
        Schema::table('asset_claims', fn (Blueprint $t) => $t->index(['user_id', 'status', 'created_at']));
        Schema::table('stocktake_targets', fn (Blueprint $t) => $t->index(['stocktake_id', 'confirmed_at']));
    }

    public function down(): void
    {
        Schema::table('case_records', function (Blueprint $t) {
            $t->dropIndex(['pic_id', 'status', 'stage']);
            $t->dropIndex(['reporter_id', 'status']);
            $t->dropIndex(['team_id', 'status', 'created_at']);
        });
        Schema::table('vehicle_requests', fn (Blueprint $t) => $t->dropIndex(['status', 'created_at']));
        Schema::table('portal_notifications', fn (Blueprint $t) => $t->dropIndex(['user_id', 'read_at', 'id']));
        Schema::table('asset_claims', fn (Blueprint $t) => $t->dropIndex(['user_id', 'status', 'created_at']));
        Schema::table('stocktake_targets', fn (Blueprint $t) => $t->dropIndex(['stocktake_id', 'confirmed_at']));
        Schema::dropIfExists('operational_heartbeats');
    }
};
