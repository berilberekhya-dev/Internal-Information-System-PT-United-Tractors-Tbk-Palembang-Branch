<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('st_people', function (Blueprint $t) {
            $t->id();
            $t->string('nrp', 80)->unique();
            $t->string('name', 160);
            $t->string('email', 254)->unique();
            $t->string('branch', 80);
            $t->string('department', 80);
            $t->string('classification', 32)->nullable();
            $t->foreignId('user_id')->nullable()->unique()->constrained();
            $t->string('duty', 20)->nullable();
            $t->boolean('active')->default(true);
            $t->timestampsTz();
        });
        Schema::create('st_reporting', function (Blueprint $t) {
            $t->foreignId('person_id')->constrained('st_people');
            $t->string('role', 20);
            $t->foreignId('user_id')->constrained();
            $t->primary(['person_id', 'role']);
        });
        Schema::create('st_requests', function (Blueprint $t) {
            $t->id();
            $t->string('reference', 40)->unique();
            $t->foreignId('person_id')->constrained('st_people');
            $t->uuid('submission_key');
            $t->unique(['person_id', 'submission_key']);
            $t->foreignId('previous_id')->nullable()->constrained('st_requests');
            foreach (['branch', 'nrp', 'name', 'email', 'department', 'classification', 'destination'] as $field) {
                $t->string($field);
            }
            $t->date('departure');
            $t->date('return_date');
            $t->text('purpose');
            foreach (['customer', 'sr_number', 'allocation'] as $field) {
                $t->string($field)->nullable();
            }
            $t->bigInteger('advance');
            $t->boolean('rough');
            $t->jsonb('expenses');
            $t->string('approval')->default('pending');
            $t->string('execution')->default('not_ready');
            $t->timestampTz('submitted_at');
            $t->timestampTz('approved_at')->nullable();
            $t->index(['branch', 'approval', 'departure']);
            $t->index(['branch', 'execution']);
        });
        Schema::create('st_steps', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->constrained('st_requests');
            $t->smallInteger('sequence');
            $t->string('role', 20);
            $t->foreignId('user_id')->constrained();
            $t->string('assigned_name');
            $t->string('status');
            $t->timestampTz('activated_at')->nullable();
            $t->timestampTz('decided_at')->nullable();
            $t->foreignId('decider_id')->nullable()->constrained('users');
            $t->string('decider_name')->nullable();
            $t->text('note')->nullable();
            $t->unique(['request_id', 'sequence']);
            $t->index(['user_id', 'status']);
        });
        DB::statement("CREATE UNIQUE INDEX st_one_pending ON st_steps(request_id) WHERE status='pending'");
        Schema::create('st_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->constrained('st_requests');
            $t->foreignId('actor_id')->nullable()->constrained('users');
            $t->string('actor_name')->nullable();
            $t->string('kind', 40);
            $t->jsonb('state');
            $t->text('note')->nullable();
            $t->string('external_reference')->nullable();
            $t->timestampTz('created_at');
            $t->index(['request_id', 'id']);
        });
        DB::statement("CREATE UNIQUE INDEX st_checkpoint_once ON st_events(request_id,kind) WHERE kind IN ('processed','completed')");
        Schema::create('st_streams', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->constrained('st_requests');
            $t->foreignId('user_id')->constrained();
            $t->foreignId('step_id')->nullable()->constrained('st_steps');
            $t->string('kind', 30);
            $t->string('stream_key')->unique();
            $t->timestampTz('next_at')->nullable()->index();
            $t->timestampTz('last_at')->nullable();
            $t->unsignedInteger('serial')->default(0);
        });
        Schema::create('st_deliveries', function (Blueprint $t) {
            $t->id();
            $t->foreignId('request_id')->constrained('st_requests');
            $t->foreignId('stream_id')->nullable()->constrained('st_streams');
            $t->string('event_key')->unique();
            $t->string('recipient');
            $t->string('kind', 40);
            $t->string('title');
            $t->text('body');
            $t->string('state', 30);
            $t->smallInteger('attempts')->default(0);
            $t->timestampTz('scheduled_at');
            $t->timestampTz('next_attempt')->nullable()->index();
            $t->timestampTz('attempted_at')->nullable();
            $t->timestampTz('delivered_at')->nullable();
            $t->timestampTz('created_at');
        });
        Schema::create('st_mail_attempts', function (Blueprint $t) {
            $t->id();
            $t->foreignId('delivery_id')->constrained('st_deliveries');
            $t->smallInteger('attempt');
            $t->string('result', 32);
            $t->timestampTz('attempted_at');
            $t->unique(['delivery_id', 'attempt']);
        });
    }

    public function down(): void
    {
        foreach (['st_mail_attempts', 'st_deliveries', 'st_streams', 'st_events', 'st_steps', 'st_requests', 'st_reporting', 'st_people'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
