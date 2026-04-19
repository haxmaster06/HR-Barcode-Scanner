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
        Schema::create('campaigns', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('token')->unique();
            $table->string('department')->nullable();
            $table->string('location')->nullable();
            $table->string('target_salary')->nullable();
            $table->string('seniority')->nullable();
            $table->text('description')->nullable();
            $table->enum('status', ['active', 'paused', 'closed'])->default('active');
            $table->integer('priority')->default(1);
            $table->timestamp('launched_at')->nullable();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('campaigns');
    }
};
