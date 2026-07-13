<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

use App\Models\Campaign;
use Illuminate\Http\JsonResponse;

class CampaignController extends Controller
{
    /**
     * Display a listing of the campaigns.
     */
    public function index(): JsonResponse
    {
        $campaigns = Campaign::with(['minEducation'])->withCount('applicants')->orderBy('created_at', 'desc')->get();
        return response()->json([
            'status' => 'success',
            'data' => $campaigns
        ]);
    }

    /**
     * Store a newly created campaign in storage.
     */
    public function store(Request $request): JsonResponse
    {
        if ($request->has('closed_at')) {
            $request->merge(['closed_at' => $this->normalizeDate($request->closed_at)]);
        }
        if ($request->has('expires_at')) {
            $request->merge(['expires_at' => $this->normalizeDate($request->expires_at)]);
        }

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'department' => 'required|string|max:255',
            'location' => 'required|string|max:255',
            'seniority' => 'required|string|max:255',
            'target_salary' => 'nullable|string|max:255',
            'description' => 'nullable|string',
            'required_skills' => 'nullable|array',
            'required_skills.*' => 'string',
            'barcode_expiry_type' => 'nullable|string|in:limited,unlimited',
            'expires_at' => 'nullable|date',
            'closed_at' => 'nullable|date',
            'min_education_id' => 'nullable|exists:education_levels,id',
            'is_scoring_enabled' => 'sometimes|boolean',
        ]);

        // Generate a unique token
        $token = strtoupper(substr($validated['department'], 0, 3)) . '-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(3)));

        $campaign = Campaign::create(array_merge($validated, [
            'token' => $token,
            'status' => 'active',
            'priority' => 'medium',
            'launched_at' => now(),
        ]));

        return response()->json([
            'status' => 'success',
            'message' => 'Kampanye berhasil dibuat',
            'data' => $campaign
        ], 201);
    }

    /**
     * Display the specified campaign by its public token.
     */
    public function showByToken(string $token): JsonResponse
    {
        // Check system maintenance mode
        $maintenanceMode = \App\Models\ScoringConfig::get('maintenance_mode', '0');
        if ($maintenanceMode === '1') {
            $message = \App\Models\ScoringConfig::get('maintenance_message', 'Sistem sedang dalam perbaikan. Silakan coba lagi nanti.');
            return response()->json([
                'status' => 'maintenance',
                'message' => $message
            ], 503);
        }

        $campaign = Campaign::with(['questions', 'minEducation'])
            ->where('token', $token)
            ->where('status', 'active')
            ->firstOrFail();

        // Validate expiration and closing date
        $isExpired = $campaign->expires_at && $campaign->expires_at->isPast();
        $isClosed = $campaign->closed_at && $campaign->closed_at->isPast();

        if ($isExpired || $isClosed) {
            return response()->json([
                'status' => 'error',
                'message' => 'Tautan lamaran ini telah kedaluwarsa atau lowongan sudah ditutup.'
            ], 410); // 410 Gone
        }

        return response()->json([
            'status' => 'success',
            'data' => $campaign
        ]);
    }

    /**
     * Update the specified campaign in storage.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $campaign = Campaign::findOrFail($id);

        if ($request->has('closed_at')) {
            $request->merge(['closed_at' => $this->normalizeDate($request->closed_at)]);
        }
        if ($request->has('expires_at')) {
            $request->merge(['expires_at' => $this->normalizeDate($request->expires_at)]);
        }

        // Validate duplicates before publishing (setting status to active)
        if ($request->input('status') === 'active' && $campaign->status !== 'active') {
            $duplicateQuestions = $campaign->questions()
                ->select('question')
                ->groupBy('question')
                ->havingRaw('COUNT(id) > 1')
                ->pluck('question');

            if ($duplicateQuestions->isNotEmpty()) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Gagal mengaktifkan kampanye. Terdapat pertanyaan ganda di kuesioner: "' . $duplicateQuestions->first() . '"'
                ], 422);
            }
        }

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'department' => 'sometimes|string|max:255',
            'location' => 'sometimes|string|max:255',
            'seniority' => 'sometimes|string|max:255',
            'target_salary' => 'nullable|string|max:255',
            'status' => 'sometimes|string|in:active,paused,closed',
            'priority' => 'sometimes|string|in:high,medium,low',
            'description' => 'nullable|string',
            'required_skills' => 'nullable|array',
            'required_skills.*' => 'string',
            'barcode_expiry_type' => 'sometimes|string|in:limited,unlimited',
            'expires_at' => 'nullable|date',
            'closed_at' => 'nullable|date',
            'min_education_id' => 'nullable|exists:education_levels,id',
            'is_scoring_enabled' => 'sometimes|boolean',
        ]);

        $campaign->update($validated);
        $campaign->load('minEducation');

        return response()->json([
            'status' => 'success',
            'message' => 'Kampanye berhasil diperbarui',
            'data' => $campaign
        ]);
    }

    /**
     * Remove the specified campaign from storage.
     */
    public function destroy(string $id): JsonResponse
    {
        $campaign = Campaign::findOrFail($id);
        $campaign->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Kampanye berhasil dihapus'
        ]);
    }

    /**
     * Remove multiple campaigns from storage.
     */
    public function bulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'exists:campaigns,id',
        ]);

        Campaign::whereIn('id', $validated['ids'])->delete();

        return response()->json([
            'status' => 'success',
            'message' => count($validated['ids']) . ' Kampanye berhasil dihapus'
        ]);
    }

    /**
     * Normalize date string to format compatible with database.
     */
    private function normalizeDate(?string $dateString): ?string
    {
        if (empty($dateString)) {
            return null;
        }

        // Check if format is DD/MM/YYYY (e.g. 30/06/2026)
        if (preg_match('/^\d{2}\/\d{2}\/\d{4}$/', $dateString)) {
            try {
                return \Carbon\Carbon::createFromFormat('d/m/Y', $dateString)->format('Y-m-d');
            } catch (\Exception $e) {
                // ignore
            }
        }

        // Check if format is DD/MM/YYYY HH:ii:ss or DD/MM/YYYY HH:ii
        if (preg_match('/^\d{2}\/\d{2}\/\d{4}\s\d{2}:\d{2}(:\d{2})?$/', $dateString)) {
            try {
                $format = strlen($dateString) > 16 ? 'd/m/Y H:i:s' : 'd/m/Y H:i';
                return \Carbon\Carbon::createFromFormat($format, $dateString)->format('Y-m-d H:i:s');
            } catch (\Exception $e) {
                // ignore
            }
        }

        // Check if format is YYYY-MM-DDTHH:MM (datetime-local format)
        if (preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/', $dateString)) {
            try {
                return \Carbon\Carbon::createFromFormat('Y-m-d\TH:i', $dateString)->format('Y-m-d H:i:s');
            } catch (\Exception $e) {
                // ignore
            }
        }

        return $dateString;
    }
}
