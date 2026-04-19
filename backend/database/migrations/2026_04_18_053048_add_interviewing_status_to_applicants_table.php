<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Add 'interviewing' to the applicants status enum.
     */
    public function up(): void
    {
        DB::statement("ALTER TABLE applicants MODIFY COLUMN status ENUM('pending', 'interviewing', 'qualified', 'rejected') DEFAULT 'pending'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("ALTER TABLE applicants MODIFY COLUMN status ENUM('pending', 'qualified', 'rejected') DEFAULT 'pending'");
    }
};
