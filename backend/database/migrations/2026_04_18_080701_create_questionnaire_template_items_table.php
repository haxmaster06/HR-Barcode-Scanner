<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('questionnaire_template_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('template_id')->constrained('questionnaire_templates')->onDelete('cascade');
            $table->unsignedBigInteger('parent_item_id')->nullable();
            $table->text('question');
            $table->string('type', 50);
            $table->json('options')->nullable();
            $table->json('logic_rules')->nullable();
            $table->integer('weight')->default(1);
            $table->json('scoring_rules')->nullable();
            $table->integer('sort_order')->default(0);
            $table->integer('step')->default(1);
            $table->timestamps();

            $table->foreign('parent_item_id')->references('id')->on('questionnaire_template_items')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('questionnaire_template_items');
    }
};
