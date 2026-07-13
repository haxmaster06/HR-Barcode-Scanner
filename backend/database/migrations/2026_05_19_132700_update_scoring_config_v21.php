<?php

use Illuminate\Database\Migrations\Migration;
use App\Models\ScoringConfig;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Scoring v2.1: Replace dynamic_questions weight with document + certificate_portfolio
     */
    public function up(): void
    {
        // New dimensions
        ScoringConfig::set('weight_document', '25', 'scoring');
        ScoringConfig::set('weight_certificate_portfolio', '15', 'scoring');

        // Update existing weights to new defaults (total = 100)
        ScoringConfig::set('weight_education', '25', 'scoring');
        ScoringConfig::set('weight_experience', '35', 'scoring');

        // Remove old dynamic weight (keep in DB but set to 0 for backward compat)
        ScoringConfig::set('weight_dynamic', '0', 'scoring');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Restore old defaults
        ScoringConfig::set('weight_education', '15', 'scoring');
        ScoringConfig::set('weight_experience', '25', 'scoring');
        ScoringConfig::set('weight_dynamic', '60', 'scoring');
        
        ScoringConfig::where('key', 'weight_document')->delete();
        ScoringConfig::where('key', 'weight_certificate_portfolio')->delete();
    }
};
