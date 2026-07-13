<?php
 
 namespace Database\Seeders;
 
 use App\Models\ScoringConfig;
 use Illuminate\Database\Seeder;
 
 class ScoringConfigSyncSeeder extends Seeder
 {
     /**
      * Run the database seeds to sync scoring weights.
      */
     public function run(): void
     {
         // Standard Organic Coconut Sugar Industry Weights (60/25/15)
         ScoringConfig::set('weight_dynamic', 60);
         ScoringConfig::set('weight_experience', 25);
         ScoringConfig::set('weight_education', 15);
         ScoringConfig::set('weight_skills', 0);
         
         // Set High Match Threshold
         ScoringConfig::set('high_match_threshold', 75);
     }
 }
