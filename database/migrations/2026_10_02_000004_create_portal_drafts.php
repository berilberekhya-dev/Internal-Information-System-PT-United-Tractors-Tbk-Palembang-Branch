<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('portal_drafts', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('type', 32);
            $t->unsignedBigInteger('parent_id')->nullable();
            $t->json('payload');
            $t->json('context')->nullable();
            $t->unsignedInteger('revision')->default(1);
            $t->string('state', 16)->default('active');
            $t->string('result_url')->nullable();
            $t->timestampTz('expires_at');
            $t->timestampsTz();
            $t->index(['user_id', 'state', 'expires_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('portal_drafts');
    }
};
