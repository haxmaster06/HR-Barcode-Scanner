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
        Schema::table('campaigns', function (Blueprint $table) {
            $table->foreignId('min_education_id')->nullable()->after('seniority')->constrained('education_levels')->nullOnDelete();
        });

        Schema::table('applicants', function (Blueprint $table) {
            $table->foreignId('education_level_id')->nullable()->after('education')->constrained('education_levels')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('campaigns', function (Blueprint $table) {
            $table->dropForeign(['min_education_id']);
            $table->dropColumn('min_education_id');
        });

        Schema::table('applicants', function (Blueprint $table) {
            $table->dropForeign(['education_level_id']);
            $table->dropColumn('education_level_id');
        });
    }
};
