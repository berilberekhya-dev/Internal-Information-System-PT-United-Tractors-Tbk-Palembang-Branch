<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('transfer_proofs', function (Blueprint $t) {
            $t->id();
            $t->string('sales_name', 200);
            $t->string('customer_name', 200);
            $t->date('transferred_on')->index();
            $t->string('payer_name', 200)->nullable();
            $t->string('destination_bank', 100);
            $t->string('destination_account', 200);
            $t->string('purpose', 1000);
            $t->text('posting_detail')->nullable();
            $t->integer('revision')->default(1);
            $t->foreignId('created_by')->constrained('users');
            $t->uuid('submission_key');
            $t->string('submission_hash', 64);
            $t->timestamps();
            $t->unique(['created_by', 'submission_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('transfer_proofs');
    }
};
