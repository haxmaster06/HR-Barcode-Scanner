<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class ScoringConfigSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $configs = [
            // Weights (%)
            ['key' => 'weight_education', 'value' => '15', 'group' => 'scoring'],
            ['key' => 'weight_experience', 'value' => '25', 'group' => 'scoring'],
            ['key' => 'weight_skills', 'value' => '20', 'group' => 'scoring'],
            ['key' => 'weight_dynamic', 'value' => '40', 'group' => 'scoring'],

            // Thresholds
            ['key' => 'threshold_qualified', 'value' => '70', 'group' => 'dashboard'],
            ['key' => 'threshold_rejected', 'value' => '40', 'group' => 'dashboard'],
            ['key' => 'high_match_threshold', 'value' => '75', 'group' => 'scoring'],

            // Score Distribution Labels / Brackets
            ['key' => 'score_elite_min', 'value' => '80', 'group' => 'dashboard'],
            ['key' => 'score_strong_min', 'value' => '60', 'group' => 'dashboard'],
            ['key' => 'score_average_min', 'value' => '40', 'group' => 'dashboard'],
        ];

        foreach ($configs as $config) {
            \App\Models\ScoringConfig::updateOrCreate(['key' => $config['key']], $config);
        }
    }
}
