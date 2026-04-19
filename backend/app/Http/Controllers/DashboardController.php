<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

use App\Models\Applicant;
use App\Models\Campaign;
use App\Models\ScoringConfig;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    /**
     * Get aggregate dashboard stats and trends.
     */
    public function index(): JsonResponse
    {
        // Fetch thresholds from config
        $tQual = (int) ScoringConfig::get('threshold_qualified', 70);
        $tRej = (int) ScoringConfig::get('threshold_rejected', 40);

        $totalApplicants = Applicant::count();
        $qualifiedCandidates = Applicant::where('score', '>=', $tQual)->count();
        $rejectedCandidates = Applicant::where(function($q) use ($tRej) {
            $q->where('status', 'rejected')->orWhere('score', '<', $tRej);
        })->count();
        
        // Calculate velocity (last 30 days)
        $velocity = [];
        for ($i = 29; $i >= 0; $i--) {
            $date = Carbon::now()->subDays($i);
            $velocity[] = [
                'date' => $date->toDateString(),
                'day' => $date->format('d M'),
                'count' => Applicant::whereDate('created_at', $date->toDateString())->count()
            ];
        }

        // Monthly summary (last 6 months)
        $monthlySummary = [];
        for ($i = 5; $i >= 0; $i--) {
            $monthStart = Carbon::now()->subMonths($i)->startOfMonth();
            $monthEnd = Carbon::now()->subMonths($i)->endOfMonth();
            $monthlySummary[] = [
                'month' => $monthStart->format('M Y'),
                'count' => Applicant::whereBetween('created_at', [$monthStart, $monthEnd])->count(),
                'qualified' => Applicant::whereBetween('created_at', [$monthStart, $monthEnd])->where('score', '>=', $tQual)->count(),
            ];
        }

        // Score Distribution Brackets from Config
        $bElite = (int) ScoringConfig::get('score_elite_min', 80);
        $bStrong = (int) ScoringConfig::get('score_strong_min', 60);
        $bAvg = (int) ScoringConfig::get('score_average_min', 40);

        $scoreDistribution = [
            "Elite ({$bElite}-100)" => Applicant::where('score', '>=', $bElite)->count(),
            "Strong ({$bStrong}-" . ($bElite - 1) . ")" => Applicant::where('score', '>=', $bStrong)->where('score', '<', $bElite)->count(),
            "Average ({$bAvg}-" . ($bStrong - 1) . ")" => Applicant::where('score', '>=', $bAvg)->where('score', '<', $bStrong)->count(),
            "Below (<{$bAvg})" => Applicant::where('score', '<', $bAvg)->count(),
        ];

        // Top Potential Candidates
        $topPotential = Applicant::with('campaign')
            ->orderBy('score', 'desc')
            ->limit(5)
            ->get()
            ->map(function($app) {
                return [
                    'id' => $app->id,
                    'name' => $app->name,
                    'role' => $app->campaign->title ?? '-',
                    'score' => $app->score,
                    'initials' => collect(explode(' ', $app->name))->map(fn($n) => mb_substr($n, 0, 1))->join('')
                ];
            });

        // Priority Placements (active campaigns)
        $priorityPlacements = Campaign::withCount('applicants')
            ->where('status', 'active')
            ->orderBy('priority', 'desc')
            ->orderBy('created_at', 'desc')
            ->limit(4)
            ->get();

        // Trends (This week vs Last week)
        $lastWeekStart = Carbon::now()->subWeek()->startOfWeek();
        $lastWeekEnd = Carbon::now()->subWeek()->endOfWeek();
        $thisWeekStart = Carbon::now()->startOfWeek();
        
        $lastWeekApplicants = Applicant::whereBetween('created_at', [$lastWeekStart, $lastWeekEnd])->count();
        $thisWeekApplicants = Applicant::where('created_at', '>=', $thisWeekStart)->count();
        $applicantTrendRaw = $lastWeekApplicants > 0 
            ? round((($thisWeekApplicants - $lastWeekApplicants) / $lastWeekApplicants) * 100) 
            : ($thisWeekApplicants > 0 ? 100 : 0);
        $applicantTrend = ($applicantTrendRaw >= 0 ? '+' : '') . "{$applicantTrendRaw}%";

        $lastWeekRejected = Applicant::whereBetween('created_at', [$lastWeekStart, $lastWeekEnd])
            ->where(function($q) use ($tRej) { $q->where('status', 'rejected')->orWhere('score', '<', $tRej); })->count();
        $thisWeekRejected = Applicant::where('created_at', '>=', $thisWeekStart)
            ->where(function($q) use ($tRej) { $q->where('status', 'rejected')->orWhere('score', '<', $tRej); })->count();
        $rejectedTrendRaw = $lastWeekRejected > 0 
            ? round((($thisWeekRejected - $lastWeekRejected) / $lastWeekRejected) * 100) 
            : 0;
        $rejectedTrend = ($rejectedTrendRaw >= 0 ? '+' : '') . "{$rejectedTrendRaw}%";

        // Active campaign count
        $activeCampaigns = Campaign::where('status', 'active')->count();

        return response()->json([
            'status' => 'success',
            'data' => [
                'stats' => [
                    'total_applicants' => [
                        'value' => $totalApplicants,
                        'trend' => $applicantTrend,
                    ],
                    'qualified_candidates' => [
                        'value' => $qualifiedCandidates,
                        'match_rate' => $totalApplicants > 0 ? (int)(($qualifiedCandidates / $totalApplicants) * 100) : 0,
                    ],
                    'rejected' => [
                        'value' => $rejectedCandidates,
                        'trend' => $rejectedTrend,
                    ],
                    'active_campaigns' => [
                        'value' => $activeCampaigns,
                    ]
                ],
                'velocity' => $velocity,
                'monthly_summary' => $monthlySummary,
                'score_distribution' => $scoreDistribution,
                'top_potential' => $topPotential,
                'priority_placements' => $priorityPlacements
            ]
        ]);
    }
}
