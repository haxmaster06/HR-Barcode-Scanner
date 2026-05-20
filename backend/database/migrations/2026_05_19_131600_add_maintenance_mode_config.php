<?php

use Illuminate\Database\Migrations\Migration;
use App\Models\ScoringConfig;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Seed maintenance mode config rows using the ScoringConfig model
        ScoringConfig::set('maintenance_mode', '0', 'system');
        ScoringConfig::set('maintenance_message', 'Sistem sedang dalam perbaikan. Silakan coba lagi nanti.', 'system');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        ScoringConfig::where('key', 'maintenance_mode')->delete();
        ScoringConfig::where('key', 'maintenance_message')->delete();
    }
};
