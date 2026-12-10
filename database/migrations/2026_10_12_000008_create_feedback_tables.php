<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('feedback_reports', function (Blueprint $t) {
            $t->id();
            $t->foreignId('reporter_id')->constrained('users');
            $t->uuid('submission_key');
            $t->string('type', 20);
            $t->string('status', 30)->default('backlog');
            $t->string('title', 160);
            $t->text('description');
            $t->string('page', 240);
            $t->string('scenario_code', 100)->nullable();
            $t->string('source', 30)->default('participant');
            $t->text('steps')->nullable();
            $t->text('actual_result')->nullable();
            $t->text('expected_result')->nullable();
            $t->unsignedInteger('revision')->default(1);
            $t->timestampTz('archived_at')->nullable();
            $t->timestampsTz();
            $t->unique(['reporter_id', 'submission_key']);
            $t->index(['archived_at', 'status', 'id']);
        });
        Schema::create('feedback_comments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('feedback_report_id')->constrained();
            $t->foreignId('author_id')->constrained('users');
            $t->uuid('submission_key');
            $t->text('body');
            $t->timestampsTz();
            $t->unique(['feedback_report_id', 'author_id', 'submission_key']);
        });
        Schema::create('feedback_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('feedback_report_id')->constrained();
            $t->foreignId('actor_id')->constrained('users');
            $t->string('action', 40);
            $t->text('note')->nullable();
            $t->jsonb('data')->default('{}');
            $t->timestampsTz();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('feedback_events');
        Schema::dropIfExists('feedback_comments');
        Schema::dropIfExists('feedback_reports');
    }
};
