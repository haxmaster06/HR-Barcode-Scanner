<?php

namespace App\Services;

use App\Models\ScoringConfig;

class ScoringService
{
    public function calculate($campaign, $data)
    {
        $score = 0;

        // Fetch weights from config
        $wEdu = (int) ScoringConfig::get('weight_education', 15);
        $wExp = (int) ScoringConfig::get('weight_experience', 25);
        $wSkill = (int) ScoringConfig::get('weight_skills', 20);
        $wDynamic = (int) ScoringConfig::get('weight_dynamic', 40);
        $highMatchThreshold = (int) ScoringConfig::get('high_match_threshold', 75);

        // 1. Education Scoring (Dynamic Weight)
        // Ratio based on hardcoded defaults (15 max)
        $eduScore = 0;
        $eduType = $data['education'] ?? '';
        $educationBaseWeights = [
            'doctorate' => 15,
            'master' => 13,
            'bachelor' => 10,
            'associate' => 7,
            'high-school' => 3,
            'other' => 5,
        ];
        
        if (isset($educationBaseWeights[$eduType])) {
            $ratio = $educationBaseWeights[$eduType] / 15;
            $eduScore = round($ratio * $wEdu, 1);
        }
        $score += $eduScore;

        // 2. Experience Scoring (Dynamic Weight)
        // Ratio based on hardcoded defaults (25 max)
        $expScore = 0;
        $expYears = $data['experience_years'] ?? '';
        $experienceBaseWeights = [
            '15+' => 25,
            '11-15' => 20,
            '6-10' => 15,
            '3-5' => 10,
            '0-2' => 3,
        ];
        
        if (isset($experienceBaseWeights[$expYears])) {
            $ratio = $experienceBaseWeights[$expYears] / 25;
            $expScore = round($ratio * $wExp, 1);
        }
        $score += $expScore;

        // 3. Skill Matching Scoring (Dynamic Weight)
        $skillScoreRaw = 0;
        $applicantSkills = $data['skills'] ?? [];
        if (!is_array($applicantSkills)) {
            $applicantSkills = is_string($applicantSkills) ? array_map('trim', explode(',', $applicantSkills)) : [];
        }
        
        $requiredSkills = $campaign->required_skills ?? [];

        if (empty($requiredSkills)) {
            // Fallback: If no required skills are set, give points based on quantity (cap at max config)
            $skillScoreRaw = min(count($applicantSkills) * ($wSkill / 5), $wSkill);
        } else {
            $requiredSkillsLower = array_map('strtolower', $requiredSkills);
            $matchCount = 0;
            foreach ($applicantSkills as $appSkill) {
                if (in_array(strtolower(trim($appSkill)), $requiredSkillsLower)) {
                    $matchCount++;
                }
            }
            $percentageMatched = $matchCount / count($requiredSkills);
            $skillScoreRaw = round($percentageMatched * $wSkill, 1);
        }
        $skillScore = min($skillScoreRaw, $wSkill);
        $score += $skillScore;

        // 4. Dynamic Weighted Scoring (Dynamic Weight)
        $dynamicAnswers = $data['dynamic_answers'] ?? [];
        $engagementScoreRaw = 0;
        $questions = $campaign->questions;
        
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

        // We assume the rules were designed for a 40 point scale. 
        // We scale it to the new dynamic weight.
        $ratioDynamic = $engagementScoreRaw / 40; 
        $engagementScore = min(round($ratioDynamic * $wDynamic, 1), $wDynamic);
        $score += $engagementScore;

        return [
            'total_score' => round($score, 1),
            'is_high_match' => $score >= $highMatchThreshold,
            'breakdown' => [
                'education' => $eduScore,
                'experience' => $expScore,
                'skills' => $skillScore,
                'dynamic_questions' => $engagementScore,
            ]
        ];
    }
}
