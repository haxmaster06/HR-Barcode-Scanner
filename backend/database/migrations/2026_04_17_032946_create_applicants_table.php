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
        Schema::create('applicants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained()->onDelete('cascade');
            $table->string('name');
            $table->string('email');
            $table->string('phone');
            $table->string('location')->nullable();
            $table->string('education')->nullable();
            $table->string('experience_years')->nullable();
            $table->string('current_job_title')->nullable();
            $table->json('skills')->nullable();
            $table->integer('score')->default(0);
            $table->enum('status', ['pending', 'qualified', 'rejected'])->default('pending');
            $table->text('executive_summary')->nullable();
            $table->timestamp('submitted_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('applicants');
    }
};
