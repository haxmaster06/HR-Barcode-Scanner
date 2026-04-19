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
        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained()->onDelete('cascade');
            $table->text('question');
            $table->enum('type', ['text', 'multiple_choice', 'dropdown', 'checkbox', 'textarea']);
            $table->json('options')->nullable();
            $table->integer('weight')->default(0);
            $table->json('scoring_rules')->nullable();
            $table->integer('sort_order')->default(0);
            $table->integer('step')->default(1);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('questions');
    }
};
