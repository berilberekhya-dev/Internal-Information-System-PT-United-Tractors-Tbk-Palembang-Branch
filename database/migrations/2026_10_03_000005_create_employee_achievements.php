<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('employee_achievements', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->restrictOnDelete();
            $t->string('kind', 30);
            $t->string('title', 160);
            $t->string('issuer', 160)->nullable();
            $t->date('achieved_on');
            $t->date('expires_on')->nullable();
            $t->text('description')->nullable();
            $t->boolean('published')->default(false);
            $t->timestampTz('published_at')->nullable();
            $t->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $t->timestampsTz();
            $t->index(['published', 'published_at']);
            $t->index(['user_id', 'kind']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('employee_achievements');
    }
};
