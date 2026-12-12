<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('message_templates', function (Blueprint $table) {
            $table->id();
            $table->string('name', 200);
            // interviewing | qualified | rejected. Sengaja string, bukan ENUM,
            // supaya menambah status baru tidak perlu ALTER TABLE.
            $table->string('status', 20)->index();
            $table->text('body');
            // Dipakai saat status interviewing untuk mengisi awal form kirim.
            $table->string('default_time', 5)->nullable();
            $table->unsignedTinyInteger('default_lead_days')->default(3);
            $table->boolean('is_default')->default(false);
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();

            $table->foreign('created_by')->references('id')->on('users')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('message_templates');
    }
};
