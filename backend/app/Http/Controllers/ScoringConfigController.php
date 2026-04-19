<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\ScoringConfig;
use App\Models\Applicant;
use App\Services\ScoringService;
use Illuminate\Support\Facades\Cache;
use Illuminate\Http\JsonResponse;

class ScoringConfigController extends Controller
{
    /**
     * Get all scoring configurations.
     */
    public function index(): JsonResponse
    {
        $configs = ScoringConfig::all()->groupBy('group');
        return response()->json([
            'status' => 'success',
            'data' => $configs
        ]);
    }

    /**
     * Update scoring configurations.
     */
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'configs' => 'required|array',
            'configs.*.key' => 'required|string',
            'configs.*.value' => 'required',
            'configs.*.group' => 'nullable|string',
        ]);

        foreach ($data['configs'] as $item) {
            ScoringConfig::set($item['key'], $item['value'], $item['group'] ?? 'scoring');
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Konfigurasi berhasil diperbarui'
        ]);
    }

    /**
     * Recalculate scores for all applicants based on current configuration.
     */
    public function recalculate(ScoringService $scoringService): JsonResponse
    {
        // Increase memory and execution time for bulk processing
        ini_set('max_execution_time', 300);
        
        $applicants = Applicant::with(['campaign.questions', 'answers'])->get();
        $count = 0;

        /** @var Applicant $applicant */
        foreach ($applicants as $applicant) {
            // Prepare data for ScoringService
            $answers = $applicant->answers->pluck('answer', 'question_id')->toArray();
            
            $data = [
                'education' => $applicant->education,
                'experience_years' => $applicant->experience_years,
                'dynamic_answers' => $answers
            ];

            $result = $scoringService->calculate($applicant->campaign, $data);
            
            // Update score and breakdown in metadata
            $applicant->score = $result['total_score'];
            $metadata = $applicant->metadata ?? [];
            if (is_string($metadata)) {
                $metadata = json_decode($metadata, true) ?? [];
            }
            $metadata['score_breakdown'] = $result['breakdown'];
            $applicant->metadata = $metadata;
            $applicant->save();
            
            $count++;
        }

        return response()->json([
            'status' => 'success',
            'message' => "Berhasil menghitung ulang skor untuk {$count} pelamar",
            'count' => $count
        ]);
    }
}
