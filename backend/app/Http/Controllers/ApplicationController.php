<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Campaign;
use App\Models\Applicant;
use App\Models\Answer;
use App\Services\ScoringService;
use App\Events\ApplicantApplied;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ApplicationController extends Controller
{
    /**
     * Store a new applicant for a given campaign.
     */
    public function store(Request $request, string $token, ScoringService $scoringService): JsonResponse
    {
        $campaign = Campaign::where('token', $token)->firstOrFail();

        // Decode dynamic_answers if it's sent as a string (FormData)
        if ($request->has('dynamic_answers') && is_string($request->dynamic_answers)) {
            $request->merge(['dynamic_answers' => json_decode($request->dynamic_answers, true)]);
        }

        // Force sync 'education' name from DB to ensure it matches scoring keys exactly
        if ($request->has('education_level_id')) {
            $eduLevel = \DB::table('education_levels')->where('id', $request->education_level_id)->first();
            if ($eduLevel) {
                $request->merge(['education' => $eduLevel->name]);
            }
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'phone' => 'required|string|max:20',
            'address' => 'required|string|max:500',
            'birth_place' => 'required|string|max:100',
            'birth_date' => 'required|date',
            'position_target' => 'nullable|string|max:255',
            'education' => 'required|string',
            'graduation_major' => 'required|string|max:255',
            'experience_years' => 'required|string',
            'current_job_title' => 'nullable|string',
            'education_level_id' => 'required|exists:education_levels,id',
            'dynamic_answers' => 'nullable|array',
            'integrity_warnings' => 'nullable|integer',
            'photo_ktp' => 'required|image|mimes:jpg,jpeg,png|max:3072',
            'photo_self' => 'required|image|mimes:jpg,jpeg,png|max:3072',
            'document_cv' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:5120',
            'document_ijazah' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:5120',
            'document_sertifikat' => 'nullable|array',
            'document_sertifikat.*' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:5120',
        ]);

        return DB::transaction(function () use ($campaign, $request, $validated, $scoringService) {
            // 1. Process File Uploads (Photos & Documents)
            $photoKtpPath = $request->file('photo_ktp')->store("applications/{$campaign->id}/photos", 'public');
            $photoSelfPath = $request->file('photo_self')->store("applications/{$campaign->id}/photos", 'public');
            
            $docCvPath = $request->hasFile('document_cv') ? $request->file('document_cv')->store("applications/{$campaign->id}/docs", 'public') : null;
            $docIjazahPath = $request->hasFile('document_ijazah') ? $request->file('document_ijazah')->store("applications/{$campaign->id}/docs", 'public') : null;
            
            $docSertPaths = [];
            $sertifikats = $request->file('document_sertifikat');
            if (is_array($sertifikats)) {
                foreach ($sertifikats as $certFile) {
                    if ($certFile && $certFile->isValid()) {
                        $docSertPaths[] = $certFile->store("applications/{$campaign->id}/docs", 'public');
                    }
                }
            } elseif ($request->hasFile('document_sertifikat')) {
                $certFile = $request->file('document_sertifikat');
                if ($certFile && $certFile->isValid()) {
                    $docSertPaths[] = $certFile->store("applications/{$campaign->id}/docs", 'public');
                }
            }

            // Process dynamic questionnaire file uploads
            $filePaths = [];
            if ($request->hasFile('files')) {
                foreach ($request->file('files') as $questionId => $file) {
                    $path = $file->store("applications/{$campaign->id}/{$questionId}", 'public');
                    $filePaths[$questionId] = $path;
                    
                    // Add file path to dynamic_answers for scoring/viewing purposes
                    $dynamicAnswers = $validated['dynamic_answers'] ?? [];
                    $dynamicAnswers[$questionId] = $path;
                    $validated['dynamic_answers'] = $dynamicAnswers;
                }
            }

            // 2. Calculate Score (Advanced)
            $scoreData = $scoringService->calculate($campaign, $validated);

            // 3. Create Applicant
            $applicant = Applicant::create([
                'campaign_id' => $campaign->id,
                'name' => $validated['name'],
                'email' => $validated['email'],
                'phone' => $validated['phone'],
                'address' => $validated['address'],
                'birth_place' => $validated['birth_place'],
                'birth_date' => $validated['birth_date'],
                'graduation_major' => $validated['graduation_major'],
                'education' => $validated['education'],
                'education_level_id' => $validated['education_level_id'],
                'experience_years' => $validated['experience_years'],
                'photo_ktp' => $photoKtpPath,
                'photo_self' => $photoSelfPath,
                'document_cv' => $docCvPath,
                'document_ijazah' => $docIjazahPath,
                'document_sertifikat' => !empty($docSertPaths) ? $docSertPaths : null,
                'position_target' => $validated['position_target'] ?? $campaign->title,
                'score' => $scoreData['total_score'],
                'status' => 'pending',
                'metadata' => [
                    'education' => $validated['education'],
                    'graduation_major' => $validated['graduation_major'],
                    'experience_years' => $validated['experience_years'],
                    'skills' => $validated['skills'] ?? [],
                    'address' => $validated['address'],
                    'birth_place' => $validated['birth_place'],
                    'birth_date' => $validated['birth_date'],
                    'integrity_warnings' => $validated['integrity_warnings'] ?? 0,
                    'dynamic_answers' => $validated['dynamic_answers'] ?? [],
                    'file_uploads' => $filePaths,
                    'score_breakdown' => $scoreData['breakdown']
                ],
            ]);

            // 4. Save Detailed Answers & Individual Scores
            if (isset($validated['dynamic_answers'])) {
                $questions = $campaign->questions->keyBy('id');
                
                foreach ($validated['dynamic_answers'] as $questionId => $ans) {
                    $question = $questions->get($questionId);
                    if (!$question) continue;

                    $answerString = is_array($ans) ? implode(', ', $ans) : (string)$ans;
                    
                    // Calculate individual answer score for Answer model
                    $ansScore = 0;
                    $rules = $question->scoring_rules;
                    if ($rules) {
                        if (is_array($ans)) {
                            foreach ($ans as $sub) $ansScore += $rules[$sub] ?? 0;
                        } else {
                            $ansScore = $rules[$ans] ?? 0;
                        }
                    }

                    Answer::create([
                        'applicant_id' => $applicant->id,
                        'question_id' => $questionId,
                        'answer' => $answerString,
                        'score' => $ansScore,
                    ]);
                }
            }

            // 5a. Save Notification to Database
            \App\Models\Notification::create([
                'type'    => 'applicant_applied',
                'title'   => 'Kandidat Baru',
                'message' => "{$applicant->name} mendaftar untuk {$campaign->title}.",
                'data'    => ['applicant_id' => $applicant->id, 'campaign_id' => $applicant->campaign_id],
            ]);

            // 5b. Trigger Realtime Event
            event(new ApplicantApplied($applicant));

            return response()->json([
                'status' => 'success',
                'message' => 'Lamaran berhasil dikirimkan',
                'data' => [
                    'id' => $applicant->id,
                    'score' => $applicant->score
                ]
            ], 201);
        });
    }

    /**
     * List applicants (HR Dashboard).
     */
    public function index(): JsonResponse
    {
        $applicants = Applicant::with(['campaign', 'answers.question'])->orderBy('score', 'desc')->get();
        return response()->json(['data' => $applicants]);
    }

    /**
     * Show a single applicant.
     */
    public function show(string $id): JsonResponse
    {
        $applicant = Applicant::with(['campaign', 'answers.question'])->findOrFail($id);
        return response()->json(['status' => 'success', 'data' => $applicant]);
    }

    /**
     * Download or stream a document file for a given applicant.
     * GET /api/applicants/{id}/documents/{type}
     * Types: photo_ktp, photo_self, document_cv, document_ijazah, document_sertifikat
     */
    public function downloadDocument(string $id, string $type)
    {
        $allowedTypes = ['photo_ktp', 'photo_self', 'document_cv', 'document_ijazah', 'document_sertifikat'];

        if (!in_array($type, $allowedTypes)) {
            return response()->json(['status' => 'error', 'message' => 'Tipe dokumen tidak valid.'], 400);
        }

        $applicant = Applicant::findOrFail($id);
        $path = $applicant->{$type};

        if (!$path || !Storage::disk('public')->exists($path)) {
            return response()->json(['status' => 'error', 'message' => 'Dokumen tidak ditemukan.'], 404);
        }

        $filename = basename($path);
        $mimeType = Storage::disk('public')->mimeType($path);

        return Storage::disk('public')->download($path, $filename, [
            'Content-Type' => $mimeType,
        ]);
    }

    /**
     * Update the status of an applicant.
     * Handled states: 'pending', 'interviewing', 'qualified', 'rejected'
     */
    public function updateStatus(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:pending,interviewing,qualified,rejected',
        ]);

        $applicant = Applicant::findOrFail($id);
        $applicant->update(['status' => $validated['status']]);

        return response()->json([
            'status' => 'success',
            'message' => 'Status pelamar berhasil diperbarui.',
            'data' => $applicant
        ]);
    }

    /**
     * Update an applicant's profile data.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $applicant = Applicant::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|email|max:255',
            'phone' => 'sometimes|string|max:50',
            'address' => 'sometimes|string|max:500',
            'education' => 'sometimes|string|max:100',
            'experience_years' => 'sometimes|string|max:10',
            'current_job_title' => 'sometimes|nullable|string|max:255',
            'birth_place' => 'sometimes|string|max:100',
            'birth_date' => 'sometimes|date',
            'education_level_id' => 'sometimes|exists:education_levels,id',
            'skills' => 'sometimes|array',
        ]);

        $applicant->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Data pelamar berhasil diperbarui.',
            'data' => $applicant->fresh(['campaign', 'answers.question']),
        ]);
    }

    /**
     * Delete an applicant and related data.
     */
    public function destroy(string $id): JsonResponse
    {
        $applicant = Applicant::findOrFail($id);
        
        // Delete related answers first
        $applicant->answers()->delete();
        $applicant->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Data pelamar berhasil dihapus.',
        ]);
    }

    /**
     * Bulk delete applicants.
     */
    public function bulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:applicants,id',
        ]);

        $applicants = Applicant::whereIn('id', $validated['ids'])->get();

        foreach ($applicants as $applicant) {
            $applicant->answers()->delete();
            $applicant->delete();
        }

        return response()->json([
            'status' => 'success',
            'message' => count($validated['ids']) . ' data pelamar berhasil dihapus.',
        ]);
    }
}
