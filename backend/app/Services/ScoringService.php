<?php

namespace App\Services;

use App\Models\ScoringConfig;

class ScoringService
{
    public function calculate($campaign, $data)
    {
        // EARLY RETURN: If scoring is disabled for this campaign
        if (isset($campaign->is_scoring_enabled) && !$campaign->is_scoring_enabled) {
            return [
                'total_score' => 0,
                'is_high_match' => false,
                'breakdown' => null,
            ];
        }

        $score = 0;

        // Fetch weights from config (database-driven, admin-configurable)
        $wEdu = (int) ScoringConfig::get('weight_education', 15);
        $wExp = (int) ScoringConfig::get('weight_experience', 25);
        $wDynamic = (int) ScoringConfig::get('weight_dynamic', 60);
        $highMatchThreshold = (int) ScoringConfig::get('high_match_threshold', 75);

        // 1. Education Scoring (Dynamic Weight)
        $eduScore = 0;
        $eduType = $data['education'] ?? '';
        $educationBaseWeights = [
            'S3' => 15,
            'S2' => 13,
            'D4/S1' => 10,
            'D3' => 7,
            'D2' => 5,
            'D1' => 4,
            'SMA/SMK' => 3,
            'SMP' => 1,
            'SD' => 0,
            'doctorate' => 15,
            'master' => 13,
            'bachelor' => 10,
            'associate' => 7,
            'high-school' => 3,
        ];
        
        if (isset($educationBaseWeights[$eduType])) {
            $ratio = $educationBaseWeights[$eduType] / 15;
            $eduScore = round($ratio * $wEdu, 1);
        }
        $score += $eduScore;

        // 2. Experience Scoring (Dynamic Weight)
        $expScore = 0;
        $expYears = $data['experience_years'] ?? '';
        $experienceBaseWeights = [
            '15+' => 25,
            '11-15' => 20,
            '6-10' => 15,
            '3-5' => 10,
            '0-2' => 5,
            'fresh-graduate' => 2,
        ];
        
        if (isset($experienceBaseWeights[$expYears])) {
            $ratio = $experienceBaseWeights[$expYears] / 25;
            $expScore = round($ratio * $wExp, 1);
        }
        $score += $expScore;

        // 3. Dynamic/Technical Scoring (Dynamic Weight)
        $dynamicAnswers = $data['dynamic_answers'] ?? [];
        $engagementScoreRaw = 0;
        $questions = $campaign->questions;
        
        // Calculate the MAXIMUM possible raw score dynamically
        // by inspecting each question's scoring_rules max value
        $maxPossibleRaw = 0;
        foreach ($questions as $q) {
            $rules = $q->scoring_rules;
            if ($rules && (is_array($rules) || is_object($rules))) {
                $rulesArray = is_array($rules) ? $rules : (array) $rules;
                $maxForQuestion = !empty($rulesArray) ? max(array_values($rulesArray)) : 5;
            } else {
                $maxForQuestion = 5; // fallback for questions without scoring_rules
            }
            $maxPossibleRaw += $maxForQuestion;
        }

        // Score each answer
        foreach ($questions as $q) {
            $ans = $dynamicAnswers[$q->id] ?? null;
            if (!$ans) continue;

            $rules = $q->scoring_rules;
            if ($rules && (is_array($rules) || is_object($rules))) {
                if (is_array($ans)) {
                    foreach ($ans as $subAns) {
                        $engagementScoreRaw += $rules[$subAns] ?? 0;
                    }
                } else {
                    $engagementScoreRaw += $rules[$ans] ?? 0;
                }
            } else {
                $engagementScoreRaw += 2;
            }
        }

        // Normalize: raw score / max possible → ratio (0-1) → multiply by weight
        $engagementScore = 0;
        if ($maxPossibleRaw > 0) {
            $ratioDynamic = $engagementScoreRaw / $maxPossibleRaw;
            $engagementScore = min(round($ratioDynamic * $wDynamic, 1), $wDynamic);
        }
        $score += $engagementScore;

        return [
            'total_score' => round($score, 1),
            'is_high_match' => $score >= $highMatchThreshold,
            'breakdown' => [
                'education' => $eduScore,
                'experience' => $expScore,
                'dynamic_questions' => $engagementScore,
            ]
        ];
    }
}
