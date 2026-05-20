<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Campaign;
use App\Models\Applicant;
use App\Events\AuditLogCreated;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class AuditLogController extends Controller
{
    /**
     * Helper to detect device type from User-Agent
     */
    private function getDeviceType(string $userAgent): string
    {
        $ua = strtolower($userAgent);
        if (strpos($ua, 'tablet') !== false || strpos($ua, 'ipad') !== false) {
            return 'tablet';
        }
        if (strpos($ua, 'mobile') !== false || strpos($ua, 'android') !== false || strpos($ua, 'iphone') !== false) {
            return 'mobile';
        }
        return 'desktop';
    }

    /**
     * Store a new audit log (Public endpoint, called by applicant frontend)
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'session_id' => 'required|string|max:64',
            'campaign_token' => 'required|string|max:255',
            'event_type' => 'required|string|in:qr_scan,campaign_view,form_start,form_step_change,frontend_validation_error,submission_success,submission_failed,file_upload_error',
            'metadata' => 'nullable|array',
        ]);

        $campaign = Campaign::where('token', $validated['campaign_token'])->first();
        if (!$campaign) {
            return response()->json(['status' => 'error', 'message' => 'Campaign not found'], 404);
        }

        $userAgent = $request->header('User-Agent', 'Unknown');
        $ipAddress = $request->ip();

        // Create the log entry
        $log = AuditLog::create([
            'session_id' => $validated['session_id'],
            'campaign_id' => $campaign->id,
            'event_type' => $validated['event_type'],
            'ip_address' => $ipAddress,
            'user_agent' => $userAgent,
            'device_type' => $this->getDeviceType($userAgent),
            'metadata' => $validated['metadata'] ?? null,
        ]);

        // Load relations for frontend before broadcasting
        $log->load(['campaign:id,title', 'applicant:id,name']);

        broadcast(new AuditLogCreated($log));

        return response()->json([
            'status' => 'success',
            'data' => $log
        ], 201);
    }

    /**
     * Get paginated audit logs (Admin dashboard)
     */
    public function index(Request $request): JsonResponse
    {
        $query = AuditLog::with(['campaign:id,title', 'applicant:id,name']);

        // Filters
        if ($request->filled('campaign_id')) {
            $query->where('campaign_id', $request->campaign_id);
        }
        if ($request->filled('event_type')) {
            $query->where('event_type', $request->event_type);
        }
        if ($request->filled('device_type')) {
            $query->where('device_type', $request->device_type);
        }
        if ($request->filled('date_from') && $request->filled('date_to')) {
            $query->byDateRange($request->date_from, $request->date_to);
        }
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('session_id', 'like', "%{$search}%")
                  ->orWhere('ip_address', 'like', "%{$search}%");
            });
        }

        $logs = $query->latest()->paginate($request->get('per_page', 20));

        return response()->json([
            'status' => 'success',
            'data' => $logs
        ]);
    }

    /**
     * Get audit log statistics (Admin dashboard)
     */
    public function stats(Request $request): JsonResponse
    {
        $query = AuditLog::query();
        
        // Optional date filter for stats
        if ($request->filled('date_from') && $request->filled('date_to')) {
            $query->byDateRange($request->date_from, $request->date_to);
        } else {
            // Default to last 30 days if no range provided
            $query->where('created_at', '>=', Carbon::now()->subDays(30));
        }

        // Today's Date limit
        $todayQuery = clone $query;
        $todayQuery->whereDate('created_at', Carbon::today());

        $totalViews = (clone $query)->whereIn('event_type', ['campaign_view', 'qr_scan'])->count();
        $todayViews = (clone $todayQuery)->whereIn('event_type', ['campaign_view', 'qr_scan'])->count();
        
        $totalStarted = (clone $query)->where('event_type', 'form_start')->count();
        $totalSubmitted = (clone $query)->where('event_type', 'submission_success')->count();

        $conversionRate = $totalViews > 0 ? round(($totalSubmitted / $totalViews) * 100, 1) : 0;

        // Traffic Data for Heatmap
        $traffic = (clone $query)
            ->select(
                DB::raw('DATE(created_at) as date'),
                DB::raw('HOUR(created_at) as hour'),
                DB::raw('COUNT(*) as count')
            )
            ->groupBy('date', 'hour')
            ->orderBy('date', 'asc')
            ->orderBy('hour', 'asc')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => [
                'total_views' => $totalViews,
                'today_views' => $todayViews,
                'total_started' => $totalStarted,
                'total_submitted' => $totalSubmitted,
                'conversion_rate' => $conversionRate,
                'traffic_heatmap' => $traffic
            ]
        ]);
    }

    /**
     * Get timeline of events for a specific session (Admin dashboard)
     */
    public function sessionTimeline(string $sessionId): JsonResponse
    {
        $logs = AuditLog::with(['campaign:id,title', 'applicant:id,name'])
            ->where('session_id', $sessionId)
            ->orderBy('created_at', 'asc')
            ->orderBy('id', 'asc')
            ->get();

        if ($logs->isEmpty()) {
            return response()->json(['status' => 'error', 'message' => 'Session not found'], 404);
        }

        return response()->json([
            'status' => 'success',
            'data' => $logs
        ]);
    }
    /**
     * Delete a single audit log.
     */
    public function destroy(string $id): JsonResponse
    {
        $log = AuditLog::find($id);
        if (!$log) {
            return response()->json(['status' => 'error', 'message' => 'Audit log not found'], 404);
        }

        $log->delete();

        return response()->json(['status' => 'success', 'message' => 'Audit log deleted successfully']);
    }

    /**
     * Bulk delete audit logs.
     */
    public function bulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'exists:audit_logs,id',
        ]);

        AuditLog::whereIn('id', $validated['ids'])->delete();

        return response()->json(['status' => 'success', 'message' => 'Audit logs deleted successfully']);
    }
}
