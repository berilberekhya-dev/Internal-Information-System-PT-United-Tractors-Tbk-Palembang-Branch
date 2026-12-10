<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('letters', function (Blueprint $t) {
            $t->id();
            $t->string('number', 200);
            $t->string('normalized_number', 200)->unique();
            $t->date('on');
            $t->text('subject');
            $t->text('recipient');
            $t->unsignedInteger('revision')->default(1);
            $t->foreignId('created_by')->constrained('users');
            $t->timestampTz('voided_at')->nullable();
            $t->text('void_reason')->nullable();
            $t->timestampsTz();
        });
        Schema::create('letter_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('letter_id')->constrained();
            $t->foreignId('actor_id')->constrained('users');
            $t->string('action');
            $t->text('reason')->nullable();
            $t->jsonb('snapshot');
            $t->timestampsTz();
        });
        Schema::create('notification_deliveries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('notification_outbox_id')->constrained();
            $t->string('channel');
            $t->string('recipient');
            $t->string('status')->default('queued');
            $t->unsignedInteger('attempts')->default(0);
            $t->text('error')->nullable();
            $t->timestampTz('attempted_at')->nullable();
            $t->timestampTz('accepted_at')->nullable();
            $t->timestampsTz();
            $t->unique(['notification_outbox_id', 'channel']);
        });
        Schema::table('vehicles', function (Blueprint $t) {
            $t->boolean('portal_enabled')->default(true);
            $t->string('gate_position')->default('unknown');
            $t->unsignedInteger('gate_version')->default(0);
        });
        Schema::table('vehicle_requests', function (Blueprint $t) {
            $t->timestampTz('permit_revoked_at')->nullable();
            $t->foreignId('permit_revoked_by')->nullable()->constrained('users');
            $t->text('permit_revocation_reason')->nullable();
        });
        Schema::create('gate_devices', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('activation_hash', 64)->nullable()->unique();
            $t->timestampTz('activation_expires_at')->nullable();
            $t->string('token_hash', 64)->nullable()->unique();
            $t->timestampTz('paired_at')->nullable();
            $t->timestampTz('revoked_at')->nullable();
            $t->timestampsTz();
        });
        Schema::create('gate_guards', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('pin_hash');
            $t->boolean('active')->default(true);
            $t->timestampsTz();
        });
        Schema::create('gate_shifts', function (Blueprint $t) {
            $t->id();
            $t->foreignId('gate_device_id')->constrained();
            $t->foreignId('gate_guard_id')->constrained();
            $t->string('token_hash', 64)->unique();
            $t->timestampTz('expires_at');
            $t->timestampTz('last_action_at');
            $t->timestampTz('ended_at')->nullable();
            $t->timestampsTz();
        });
        Schema::create('gate_tokens', function (Blueprint $t) {
            $t->id();
            $t->foreignId('vehicle_request_id')->constrained();
            $t->foreignId('user_id')->constrained();
            $t->string('code_hash', 64)->unique();
            $t->unsignedInteger('vehicle_version');
            $t->unsignedInteger('gate_version');
            $t->timestampTz('expires_at');
            $t->timestampTz('consumed_at')->nullable();
            $t->timestampsTz();
        });
        Schema::create('gate_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('vehicle_id')->nullable()->constrained();
            $t->foreignId('vehicle_request_id')->nullable()->constrained();
            $t->foreignId('gate_device_id')->nullable()->constrained();
            $t->foreignId('gate_guard_id')->nullable()->constrained();
            $t->foreignId('actor_id')->nullable()->constrained('users');
            $t->uuid('submission_key')->nullable()->unique();
            $t->string('action');
            $t->string('result');
            $t->text('reason')->nullable();
            $t->jsonb('snapshot');
            $t->timestampsTz();
        });
    }

    public function down(): void
    {
        foreach (['gate_events', 'gate_tokens', 'gate_shifts', 'gate_guards', 'gate_devices'] as $name) {
            Schema::dropIfExists($name);
        }
        Schema::table('vehicle_requests', function (Blueprint $t) {
            $t->dropConstrainedForeignId('permit_revoked_by');
            $t->dropColumn(['permit_revoked_at', 'permit_revocation_reason']);
        });
        Schema::table('vehicles', fn (Blueprint $t) => $t->dropColumn(['portal_enabled', 'gate_position', 'gate_version']));
        Schema::dropIfExists('notification_deliveries');
        Schema::dropIfExists('letter_events');
        Schema::dropIfExists('letters');
    }
};
