<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Applicant;
use App\Services\ScoringService;

class RepairApplicantData extends Command
{
    protected $signature = 'app:repair-applicants';
    protected $description = 'Repair and populate metadata for existing applicants';

    public function handle(ScoringService $scoringService)
    {
        $this->info('Starting repair process...');
        $applicants = Applicant::all();

        foreach ($applicants as $applicant) {
            $this->comment("Processing applicant: {$applicant->name} ({$applicant->id})");

            $campaign = $applicant->campaign;
            if (!$campaign) {
                $this->error("No campaign found for applicant {$applicant->id}. Skipping.");
                continue;
            }

            // Re-map essential data for scoring
            $data = [
                'education' => $applicant->education,
                'experience_years' => $applicant->experience_years,
                'dynamic_answers' => $applicant->answers->pluck('answer', 'question_id')->toArray(),
            ];

            // Calculate actual score breakdown
            $scoreData = $scoringService->calculate($campaign, $data);

            // Update metadata and position_target
            $applicant->update([
                'position_target' => $applicant->position_target ?? $campaign->title,
                'metadata' => [
                    'education' => $applicant->education,
                    'experience_years' => $applicant->experience_years,
                    'integrity_warnings' => $applicant->metadata['integrity_warnings'] ?? 0,
                    'dynamic_answers' => $data['dynamic_answers'],
                    'score_breakdown' => $scoreData['breakdown']
                ],
                'score' => $scoreData['total_score'] // Sync final score as well
            ]);
        }

        $this->info('Repair process completed successfully.');
    }
}
