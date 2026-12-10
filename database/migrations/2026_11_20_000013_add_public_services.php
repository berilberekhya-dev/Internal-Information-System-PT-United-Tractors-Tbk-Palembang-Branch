<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const OWNERS = [
        'case_records' => 'reporter_id',
        'case_events' => 'actor_id',
        'feedback_reports' => 'reporter_id',
        'feedback_comments' => 'author_id',
        'feedback_events' => 'actor_id',
        'vehicle_requests' => 'user_id',
        'gate_tokens' => 'user_id',
        'portal_drafts' => 'user_id',
        'attachments' => 'uploaded_by',
    ];

    public function up(): void
    {
        Schema::create('guest_applicants', function (Blueprint $t) {
            $t->id();
            $t->string('email_key', 64)->index();
            $t->text('email');
            $t->string('name', 160);
            $t->string('employee_id', 40);
            $t->unique(['email_key', 'name', 'employee_id']);
            $t->timestamps();
        });
        foreach (self::OWNERS as $table => $owner) {
            Schema::table($table, function (Blueprint $t) use ($owner) {
                $t->foreignId($owner)->nullable()->change();
                $t->foreignId('guest_applicant_id')->nullable()->constrained()->restrictOnDelete()->index();
            });
            DB::statement("ALTER TABLE {$table} ADD CONSTRAINT {$table}_one_actor CHECK (num_nonnulls({$owner}, guest_applicant_id) = 1)");
        }
        Schema::table('vehicles', fn (Blueprint $t) => $t->foreignId('guest_borrower_id')->nullable()->constrained('guest_applicants')->restrictOnDelete());
        DB::statement('ALTER TABLE vehicles ADD CONSTRAINT vehicles_one_borrower CHECK (num_nonnulls(current_borrower_id, guest_borrower_id) <= 1)');
        Schema::table('case_records', fn (Blueprint $t) => $t->uuid('guest_submission_key')->nullable()->unique());
        Schema::table('feedback_reports', fn (Blueprint $t) => $t->unique(['guest_applicant_id', 'submission_key']));
        Schema::table('feedback_comments', fn (Blueprint $t) => $t->unique(['feedback_report_id', 'guest_applicant_id', 'submission_key'], 'feedback_guest_comment_key'));
        Schema::create('guest_notices', function (Blueprint $t) {
            $t->id();
            $t->foreignId('guest_applicant_id')->constrained()->restrictOnDelete();
            $t->string('event_key')->unique();
            $t->string('title');
            $t->string('path');
            $t->string('state')->default('pending');
            $t->timestamps();
        });
    }

    public function down(): void
    {
        if (DB::table('guest_applicants')->exists()) {
            throw new RuntimeException('Public submissions require a forward migration or an isolated backup restore.');
        }
        Schema::dropIfExists('guest_notices');
        Schema::table('feedback_reports', fn (Blueprint $t) => $t->dropUnique(['guest_applicant_id', 'submission_key']));
        Schema::table('feedback_comments', fn (Blueprint $t) => $t->dropUnique('feedback_guest_comment_key'));
        Schema::table('case_records', function (Blueprint $t) {
            $t->dropUnique(['guest_submission_key']);
            $t->dropColumn('guest_submission_key');
        });
        DB::statement('ALTER TABLE vehicles DROP CONSTRAINT vehicles_one_borrower');
        Schema::table('vehicles', fn (Blueprint $t) => $t->dropColumn('guest_borrower_id'));
        foreach (self::OWNERS as $table => $owner) {
            DB::statement("ALTER TABLE {$table} DROP CONSTRAINT {$table}_one_actor");
            Schema::table($table, function (Blueprint $t) use ($owner) {
                $t->dropColumn('guest_applicant_id');
                $t->foreignId($owner)->nullable(false)->change();
            });
        }
        Schema::dropIfExists('guest_applicants');
    }
};
