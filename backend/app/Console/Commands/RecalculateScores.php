<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Applicant;
use App\Services\ScoringService;

class RecalculateScores extends Command
{
    protected $signature = 'app:recalculate-scores';
    protected $description = 'Recalculate all applicant scores using the latest ScoringService rules';

    public function handle(ScoringService $scoringService): void
    {
        $this->info('Recalculating scores for all applicants...');

        $applicants = Applicant::with(['campaign.questions', 'answers'])->get();
        $bar = $this->output->createProgressBar($applicants->count());

        foreach ($applicants as $applicant) {
            // Prepare data for ScoringService
            $dynamicAnswers = $applicant->answers->pluck('answer', 'question_id')->toArray();
            
            // Re-map multiple choice answers if they were stored as comma-separated strings
            foreach ($dynamicAnswers as $qId => $ans) {
                if (str_contains($ans, ', ')) {
                    $dynamicAnswers[$qId] = explode(', ', $ans);
                }
            }

            $data = [
                'education' => $applicant->education,
                'experience_years' => $applicant->experience_years,
                'dynamic_answers' => $dynamicAnswers,
            ];

            // Re-calculate using the actual logic
            $result = $scoringService->calculate($applicant->campaign, $data);

            // Update applicant
            $metadata = $applicant->metadata ?? [];
            $metadata['score_breakdown'] = $result['breakdown'];
            
            $applicant->score = $result['total_score'];
            $applicant->metadata = $metadata;
            $applicant->save();

            $bar->advance();
        }

        $bar->finish();
        $this->info("\n✅ Succesfully recalculated scores for " . $applicants->count() . " applicants.");
    }
}
