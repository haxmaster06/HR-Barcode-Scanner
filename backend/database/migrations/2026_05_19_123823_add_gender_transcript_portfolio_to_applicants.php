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
        if (!Schema::hasColumn('applicants', 'gender')) {
            Schema::table('applicants', function (Blueprint $table) {
                $table->enum('gender', ['male', 'female'])->nullable()->after('email');
            });
        }
        if (!Schema::hasColumn('applicants', 'document_transcript')) {
            Schema::table('applicants', function (Blueprint $table) {
                $table->string('document_transcript')->nullable()->after('document_ijazah');
            });
        }
        if (!Schema::hasColumn('applicants', 'portfolio_url')) {
            Schema::table('applicants', function (Blueprint $table) {
                $table->string('portfolio_url', 500)->nullable()->after('current_job_title');
            });
        }
        if (!Schema::hasColumn('applicants', 'github_url')) {
            Schema::table('applicants', function (Blueprint $table) {
                $table->string('github_url', 500)->nullable()->after('portfolio_url');
            });
        }
        if (!Schema::hasColumn('applicants', 'document_portfolio')) {
            Schema::table('applicants', function (Blueprint $table) {
                $table->string('document_portfolio')->nullable()->after('document_transcript');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('applicants', function (Blueprint $table) {
            $table->dropColumn([
                'gender',
                'document_transcript',
                'portfolio_url',
                'github_url',
                'document_portfolio'
            ]);
        });
    }
};
