<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->string('employee_id')->unique();
            $t->string('role_code');
            $t->string('department')->nullable();
            $t->string('location')->nullable();
            $t->boolean('active')->default(true);
            $t->boolean('must_change_password')->default(true);
            $t->json('capabilities')->nullable();
        });
        Schema::create('teams', function (Blueprint $t) {
            $t->id();
            $t->string('name')->unique();
            $t->string('code')->unique();
            $t->timestamps();
        });
        Schema::create('team_user', function (Blueprint $t) {
            $t->foreignId('team_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->unique(['team_id', 'user_id']);
        });
        Schema::create('vehicles', function (Blueprint $t) {
            $t->id();
            $t->string('plate')->unique();
            $t->string('name');
            $t->string('kind');
            $t->boolean('active')->default(true);
            $t->foreignId('holder_id')->nullable()->constrained('users');
            $t->foreignId('approver_id')->constrained('users');
            $t->foreignId('backup_approver_id')->nullable()->constrained('users');
            $t->string('condition')->default('normal');
            $t->foreignId('current_borrower_id')->nullable()->constrained('users');
            $t->unsignedBigInteger('current_request_id')->nullable();
            $t->date('valid_p2h_on')->nullable();
            $t->unsignedInteger('version')->default(0);
            $t->json('optional_equipment')->nullable();
            $t->timestamps();
        });
        Schema::create('vehicle_requests', function (Blueprint $t) {
            $t->id();
            $t->foreignId('vehicle_id')->constrained();
            $t->foreignId('user_id')->constrained();
            $t->uuid('submission_key')->unique();
            $t->text('purpose');
            $t->string('inspection_kind');
            $t->date('inspection_on');
            $t->unsignedInteger('snapshot_version');
            $t->json('answers');
            $t->json('fitness');
            $t->string('conclusion');
            $t->json('consent');
            $t->string('status')->default('pending');
            $t->foreignId('decided_by')->nullable()->constrained('users');
            $t->timestampTz('decided_at')->nullable();
            $t->text('decision_reason')->nullable();
            $t->timestampsTz();
            $t->index(['vehicle_id', 'inspection_on', 'status']);
            $t->index(['user_id', 'status']);
        });
        Schema::create('request_revisions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('vehicle_request_id')->constrained();
            $t->json('snapshot');
            $t->timestampsTz();
        });
        Schema::create('assets', function (Blueprint $t) {
            $t->id();
            $t->string('asset_number')->unique();
            $t->string('serial_number')->unique();
            $t->string('material');
            $t->string('brand');
            $t->string('condition')->default('normal');
            $t->string('location');
            $t->foreignId('user_id')->nullable()->constrained('users');
            $t->string('external_name')->nullable();
            $t->string('external_position')->nullable();
            $t->string('external_organization')->nullable();
            $t->foreignId('pic_id')->constrained('users');
            $t->unsignedInteger('version')->default(0);
            $t->timestamps();
        });
        Schema::create('asset_claims', function (Blueprint $t) {
            $t->id();
            $t->foreignId('asset_id')->nullable()->constrained();
            $t->foreignId('user_id')->constrained();
            $t->string('asset_number');
            $t->string('serial_number');
            $t->string('status')->default('pending');
            $t->unsignedInteger('snapshot_version')->nullable();
            $t->foreignId('decided_by')->nullable()->constrained('users');
            $t->text('reason')->nullable();
            $t->timestampTz('decided_at')->nullable();
            $t->timestampsTz();
        });
        Schema::create('stocktakes', function (Blueprint $t) {
            $t->id();
            $t->string('title');
            $t->date('starts_on');
            $t->date('ends_on');
            $t->foreignId('created_by')->constrained('users');
            $t->timestamps();
        });
        Schema::create('stocktake_targets', function (Blueprint $t) {
            $t->id();
            $t->foreignId('stocktake_id')->constrained();
            $t->foreignId('asset_id')->constrained();
            $t->foreignId('confirmed_by')->nullable()->constrained('users');
            $t->timestampTz('confirmed_at')->nullable();
            $t->json('snapshot')->nullable();
            $t->timestampsTz();
            $t->unique(['stocktake_id', 'asset_id']);
        });
        Schema::create('case_records', function (Blueprint $t) {
            $t->id();
            $t->string('kind');
            $t->foreignId('reporter_id')->constrained('users');
            $t->foreignId('team_id')->constrained();
            $t->foreignId('pic_id')->nullable()->constrained('users');
            $t->foreignId('asset_id')->nullable()->constrained();
            $t->string('title');
            $t->text('description');
            $t->string('location')->nullable();
            $t->string('status')->default('open');
            $t->string('stage')->default('assigned');
            $t->text('resolution')->nullable();
            $t->timestampTz('closed_at')->nullable();
            $t->timestampsTz();
            $t->index(['kind', 'status', 'team_id']);
        });
        Schema::create('case_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('case_record_id')->constrained();
            $t->foreignId('actor_id')->constrained('users');
            $t->string('action');
            $t->text('note')->nullable();
            $t->json('data')->nullable();
            $t->timestampsTz();
        });
        Schema::create('information', function (Blueprint $t) {
            $t->id();
            $t->string('title');
            $t->string('kind');
            $t->text('description');
            $t->timestampTz('starts_at')->nullable();
            $t->string('location')->nullable();
            $t->boolean('published')->default(false);
            $t->foreignId('created_by')->constrained('users');
            $t->timestampsTz();
        });
        Schema::create('attachments', function (Blueprint $t) {
            $t->id();
            $t->string('owner_type');
            $t->unsignedBigInteger('owner_id');
            $t->string('phase')->default('submission');
            $t->string('path');
            $t->string('original_name');
            $t->string('mime');
            $t->unsignedBigInteger('size');
            $t->string('sha256', 64);
            $t->foreignId('uploaded_by')->constrained('users');
            $t->timestampsTz();
            $t->index(['owner_type', 'owner_id']);
        });
        Schema::create('audit_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('actor_id')->nullable()->constrained('users');
            $t->string('action');
            $t->string('subject_type');
            $t->unsignedBigInteger('subject_id');
            $t->json('data')->nullable();
            $t->uuid('request_id')->nullable();
            $t->timestampsTz();
        });
        Schema::create('notification_outboxes', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained();
            $t->string('dedupe_key')->unique();
            $t->json('payload');
            $t->timestampTz('published_at')->nullable();
            $t->timestampsTz();
            $t->index('published_at');
        });
        Schema::create('portal_notifications', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained();
            $t->string('dedupe_key')->unique();
            $t->json('payload');
            $t->timestampTz('read_at')->nullable();
            $t->timestampsTz();
            $t->index(['user_id', 'read_at']);
        });
    }

    public function down(): void
    {
        foreach (['portal_notifications', 'notification_outboxes', 'audit_events', 'attachments', 'information', 'case_events', 'case_records', 'stocktake_targets', 'stocktakes', 'asset_claims', 'assets', 'request_revisions', 'vehicle_requests', 'vehicles', 'team_user', 'teams'] as $name) {
            Schema::dropIfExists($name);
        }
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['employee_id', 'role_code', 'department', 'location', 'active', 'must_change_password', 'capabilities']));
    }
};
