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
        Schema::table('questions', function (Blueprint $table) {
            $table->boolean('is_scored')->default(false)->after('options');
            $table->string('media_path')->nullable()->after('is_scored');
            $table->string('layout_type', 50)->default('default')->after('media_path');
            // 'default', 'split', 'layered'
        });

        Schema::table('questionnaire_template_items', function (Blueprint $table) {
            $table->boolean('is_scored')->default(false)->after('options');
            $table->string('media_path')->nullable()->after('is_scored');
            $table->string('layout_type', 50)->default('default')->after('media_path');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            $table->dropColumn(['is_scored', 'media_path', 'layout_type']);
        });

        Schema::table('questionnaire_template_items', function (Blueprint $table) {
            $table->dropColumn(['is_scored', 'media_path', 'layout_type']);
        });
    }
};
