<?php

namespace App\Services;

use App\Models\ScoringConfig;

class ScoringService
{
    public function calculate($campaign, $data)
    {
        $isApplicantScoringEnabled = $data['is_scoring_enabled'] ?? null;

        // EARLY RETURN: If scoring is disabled for this campaign AND not explicitly enabled for the applicant
        if (isset($campaign->is_scoring_enabled) && !$campaign->is_scoring_enabled) {
            if ($isApplicantScoringEnabled !== true) {
                return [
                    'total_score' => 0,
                    'is_high_match' => false,
                    'breakdown' => null,
                ];
            }
        }

        $score = 0;

        // Fetch weights from config (database-driven, admin-configurable)
        // v2.1: 4 dimensions — no more dynamic_questions in final score
        $wEdu = (int) ScoringConfig::get('weight_education', 25);
        $wExp = (int) ScoringConfig::get('weight_experience', 35);
        $wDoc = (int) ScoringConfig::get('weight_document', 25);
        $wCert = (int) ScoringConfig::get('weight_certificate_portfolio', 15);
        $highMatchThreshold = (int) ScoringConfig::get('high_match_threshold', 75);

        // 1. Education Scoring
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

        // 2. Experience Scoring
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

        // 3. Document Completeness Scoring
        $docScore = 0;
        $docChecklist = [
            'photo_ktp',
            'photo_self',
            'document_cv',
            'document_ijazah',
        ];
        $docTotal = count($docChecklist);
        $docFilled = 0;
        foreach ($docChecklist as $field) {
            if (!empty($data[$field] ?? null)) {
                $docFilled++;
            }
        }
        if ($docTotal > 0) {
            $docScore = round(($docFilled / $docTotal) * $wDoc, 1);
        }
        $score += $docScore;

        // 4. Certificate & Portfolio Scoring
        $certScore = 0;
        $certItems = [
            'document_sertifikat',  // array of certificates
            'document_transcript',
            'document_portfolio',
            'portfolio_url',
            'github_url',
        ];
        $certTotal = count($certItems);
        $certFilled = 0;
        foreach ($certItems as $field) {
            $val = $data[$field] ?? null;
            if (is_array($val) && count($val) > 0) {
                $certFilled++;
            } elseif (!empty($val)) {
                $certFilled++;
            }
        }
        if ($certTotal > 0) {
            $certScore = round(($certFilled / $certTotal) * $wCert, 1);
        }
        $score += $certScore;

        return [
            'total_score' => round($score, 1),
            'is_high_match' => $score >= $highMatchThreshold,
            'breakdown' => [
                'education' => $eduScore,
                'experience' => $expScore,
                'document_completeness' => $docScore,
                'certificate_portfolio' => $certScore,
            ]
        ];
    }
}
