<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Campaign;
use App\Models\Applicant;
use App\Models\Answer;
use App\Models\EducationLevel;
use App\Services\ScoringService;
use App\Events\ApplicantApplied;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;

class ApplicationController extends Controller
{
    /**
     * Store a new applicant for a given campaign.
     */
    public function store(Request $request, string $token, ScoringService $scoringService): JsonResponse
    {
        $campaign = Campaign::where('token', $token)->firstOrFail();

        // Prevent submission if campaign is expired or closed
        $isExpired = $campaign->expires_at && $campaign->expires_at->isPast();
        $isClosed = $campaign->closed_at && $campaign->closed_at->isPast();

        if ($isExpired || $isClosed) {
            $reason = $isClosed ? 'lowongan sudah ditutup' : 'telah melewati batas akhir pendaftaran';
            return response()->json([
                'status' => 'error',
                'message' => "Lamaran ditolak. Kampanye ini {$reason}."
            ], 410);
        }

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
            'email' => 'nullable|email|max:255',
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
            'photo_ktp' => 'required|file|mimes:jpg,jpeg,png,webp|max:10240',
            'photo_self' => 'required|file|mimes:jpg,jpeg,png,webp|max:10240',
            'document_cv' => 'nullable|file|mimes:pdf,jpg,jpeg,png,webp|max:20480',
            'document_ijazah' => 'nullable|file|mimes:pdf,jpg,jpeg,png,webp|max:20480',
            'document_sertifikat' => 'nullable|array',
            'document_sertifikat.*' => 'nullable|file|mimes:pdf,jpg,jpeg,png,webp|max:20480',
            'gender' => 'required|in:male,female',
            'document_transcript' => 'nullable|file|mimes:pdf,jpg,jpeg,png,webp|max:20480',
            'portfolio_url' => 'nullable|string|max:500',
            'github_url' => 'nullable|string|max:500',
            'document_portfolio' => 'nullable|file|mimes:pdf,jpg,jpeg,png,webp|max:20480',
        ]);

        $applicant = DB::transaction(function () use ($campaign, $request, $validated, $scoringService) {
            // 1. Process File Uploads (Photos & Documents)
            $ktpEncryption = app(\App\Services\KtpEncryptionService::class);
            $photoKtpPath = $ktpEncryption->encryptAndStore($request->file('photo_ktp'), "applications/{$campaign->id}/photos");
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
            
            $docTranscriptPath = $request->hasFile('document_transcript') ? $request->file('document_transcript')->store("applications/{$campaign->id}/docs", 'public') : null;
            $docPortfolioPath = $request->hasFile('document_portfolio') ? $request->file('document_portfolio')->store("applications/{$campaign->id}/docs", 'public') : null;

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
                'is_scoring_enabled' => $campaign->is_scoring_enabled !== false,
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
                'current_job_title' => $validated['current_job_title'] ?? null,
                'photo_ktp' => $photoKtpPath,
                'photo_self' => $photoSelfPath,
                'document_cv' => $docCvPath,
                'document_ijazah' => $docIjazahPath,
                'document_sertifikat' => !empty($docSertPaths) ? $docSertPaths : null,
                'gender' => $validated['gender'],
                'document_transcript' => $docTranscriptPath,
                'portfolio_url' => $validated['portfolio_url'] ?? null,
                'github_url' => $validated['github_url'] ?? null,
                'document_portfolio' => $docPortfolioPath,
                'position_target' => $validated['position_target'] ?? $campaign->title,
                'score' => $scoreData['total_score'],
                'status' => 'pending',
                'submitted_at' => now(),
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

            return $applicant;
        });

        // After successful transaction — broadcast notification (best-effort, won't rollback data on failure)
        try {
            // 5a. Save Notification to Database
            \App\Models\Notification::create([
                'type'    => 'applicant_applied',
                'title'   => 'Kandidat Baru',
                'message' => "{$applicant->name} mendaftar untuk {$campaign->title}.",
                'data'    => ['applicant_id' => $applicant->id, 'campaign_id' => $applicant->campaign_id],
            ]);

            // 5b. Trigger Realtime Event
            event(new ApplicantApplied($applicant));
        } catch (\Throwable $e) {
            // Log broadcast failure but don't fail the request — data is already saved
            \Log::warning('Broadcast notification failed: ' . $e->getMessage());
        }

        // 6. Log Audit (submission_success)
        if ($request->has('session_id')) {
            \App\Models\AuditLog::create([
                'session_id' => $request->session_id,
                'campaign_id' => $campaign->id,
                'applicant_id' => $applicant->id,
                'event_type' => 'submission_success',
                'ip_address' => $request->ip(),
                'user_agent' => $request->header('User-Agent', 'Unknown'),
                'device_type' => strpos(strtolower($request->header('User-Agent')), 'mobile') !== false ? 'mobile' : 'desktop',
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Lamaran berhasil dikirimkan',
            'data' => [
                'id' => $applicant->id,
                'score' => $applicant->score
            ]
        ], 201);
    }

    /**
     * List applicants (HR Dashboard) with server-side filtering and pagination.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Applicant::with(['campaign', 'answers.question']);

        // 1. Search (Name/Email)
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // 2. Campaign Filter
        if ($request->filled('campaign') && $request->campaign !== 'Semua Posisi') {
            $query->whereHas('campaign', function($q) use ($request) {
                $q->where('title', $request->campaign);
            });
        }

        // 3. Status Filter
        if ($request->filled('status') && $request->status !== 'Semua Status') {
            $query->where('status', $request->status);
        }

        // 4. Score Filter
        if ($request->filled('score_range') && $request->score_range !== 'Semua Skor') {
            switch ($request->score_range) {
                case 'Sangat Direkomendasikan (≥ 80%)':
                case '80% - 100%':
                    $query->where('score', '>=', 80);
                    break;
                case 'Direkomendasikan (60% - 79%)':
                case '60% - 79%':
                    $query->whereBetween('score', [60, 79.9]);
                    break;
                case 'Dipertimbangkan (40% - 59%)':
                    $query->whereBetween('score', [40, 59.9]);
                    break;
                case 'Tidak Disarankan (< 40%)':
                case '< 60%':
                    $query->where('score', '<', 40);
                    break;
            }
        }

        // 5. Priority Filter
        if ($request->filled('priority') && $request->priority !== 'Semua Prioritas') {
            $pMap = ['Tinggi' => 'high', 'Sedang' => 'medium', 'Rendah' => 'low'];
            if (isset($pMap[$request->priority])) {
                $query->whereHas('campaign', function($q) use ($pMap, $request) {
                    $q->where('priority', $pMap[$request->priority]);
                });
            }
        }

        // 6. Education Filter — daftar id jenjang master (education_levels), dipisah koma.
        // Baris lama tanpa education_level_id ditangkap lewat nama jenjang di kolom `education`.
        if ($request->filled('education_levels')) {
            $ids = array_values(array_filter(array_map('intval', explode(',', (string) $request->education_levels))));
            if ($ids) {
                $names = EducationLevel::whereIn('id', $ids)->pluck('name');
                $query->where(function ($q) use ($ids, $names) {
                    $q->whereIn('education_level_id', $ids)
                      ->orWhere(fn ($q) => $q->whereNull('education_level_id')->whereIn('education', $names));
                });
            }
        }

        // 6b. Gender Filter
        if (in_array($request->gender, ['male', 'female'], true)) {
            $query->where('gender', $request->gender);
        }

        // 7. Experience Filter
        if ($request->filled('experience') && $request->experience !== 'Semua Pengalaman') {
            $exp = $request->experience;
            if ($exp === 'Lulusan Baru (< 2 Tahun)' || $exp === 'Lulusan Baru') {
                $query->whereIn('experience_years', ['fresh-graduate', '0-2']);
            } elseif ($exp === 'Menengah (2-5 Tahun)' || $exp === '2-5 Tahun') {
                $query->where('experience_years', '3-5');
            } elseif ($exp === 'Senior (> 5 Tahun)' || $exp === '5+ Tahun') {
                $query->whereIn('experience_years', ['6-10', '11-15', '15+']);
            }
        }

        // 8. Date Filter
        if ($request->filled('date_filter') && $request->date_filter !== 'Semua Waktu') {
            switch ($request->date_filter) {
                case 'Hari Ini':
                    $query->whereDate('created_at', now()->today());
                    break;
                case 'Dalam 7 Hari':
                    $query->where('created_at', '>=', now()->subDays(7));
                    break;
                case 'Bulan Ini':
                    $query->whereMonth('created_at', now()->month)
                          ->whereYear('created_at', now()->year);
                    break;
            }
        }

        // 9. Sorting
        $sortBy = $request->get('sort_by', 'created_at');
        $order = $request->get('order', 'desc');
        
        // Allowed sort columns
        if (in_array($sortBy, ['name', 'email', 'score', 'status', 'created_at'])) {
            $query->orderBy($sortBy, $order);
        } else {
            $query->orderBy('created_at', 'desc');
        }

        $perPage = $request->get('per_page', 15);
        $applicants = $query->paginate($perPage);

        // Attach signed file URLs so the dashboard never links to raw /storage/ paths.
        $applicants->getCollection()->each(fn ($applicant) => $this->attachFileUrls($applicant));

        return response()->json($applicants);
    }

    /**
     * Show a single applicant.
     */
    public function show(string $id): JsonResponse
    {
        $applicant = Applicant::with(['campaign', 'answers.question'])->findOrFail($id);
        $this->attachFileUrls($applicant);
        return response()->json(['status' => 'success', 'data' => $applicant]);
    }

    /**
     * Build short-lived signed URLs for an applicant's uploaded files and attach
     * them as `file_urls`. The dashboard uses these instead of direct /storage/
     * links, so the raw files can stay off the public web root.
     */
    private function attachFileUrls(Applicant $applicant): void
    {
        $ttl = now()->addHours(6);
        $urls = [];

        $simpleTypes = [
            'photo_ktp',
            'photo_self',
            'document_cv',
            'document_ijazah',
            'document_transcript',
            'document_portfolio',
        ];
        foreach ($simpleTypes as $type) {
            if ($applicant->{$type}) {
                $urls[$type] = URL::temporarySignedRoute('applicant.file', $ttl, [
                    'id' => $applicant->id,
                    'type' => $type,
                ]);
            }
        }

        if (is_array($applicant->document_sertifikat)) {
            $urls['document_sertifikat'] = [];
            foreach (array_keys($applicant->document_sertifikat) as $index) {
                $urls['document_sertifikat'][] = URL::temporarySignedRoute('applicant.file', $ttl, [
                    'id' => $applicant->id,
                    'type' => 'document_sertifikat',
                    'index' => $index,
                ]);
            }
        }

        $metadata = $applicant->metadata ?? [];
        if (is_string($metadata)) {
            $metadata = json_decode($metadata, true) ?? [];
        }
        $fileUploads = $metadata['file_uploads'] ?? [];
        if (is_array($fileUploads) && !empty($fileUploads)) {
            $urls['dynamic'] = [];
            foreach (array_keys($fileUploads) as $questionId) {
                $urls['dynamic'][$questionId] = URL::temporarySignedRoute('applicant.file', $ttl, [
                    'id' => $applicant->id,
                    'type' => 'dynamic',
                    'qid' => $questionId,
                ]);
            }
        }

        $applicant->setAttribute('file_urls', $urls);
        $applicant->makeVisible('file_urls');
    }

    /**
     * Stream an applicant's uploaded file. Reached only through a valid signed
     * URL (see attachFileUrls). The real storage path is always resolved from
     * the applicant record — never from client input — so it can't be abused to
     * read arbitrary files.
     */
    public function serveFile(Request $request, string $id, string $type)
    {
        $applicant = Applicant::findOrFail($id);

        // KTP is stored encrypted; decrypt and stream it directly.
        if ($type === 'photo_ktp') {
            $path = $applicant->photo_ktp;
            if (!$path) {
                abort(404);
            }
            $decrypted = app(\App\Services\KtpEncryptionService::class)->decrypt($path);
            if ($decrypted === null) {
                abort(404);
            }
            $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));
            $mime = match ($extension) {
                'png' => 'image/png',
                'webp' => 'image/webp',
                default => 'image/jpeg',
            };
            return response($decrypted, 200)
                ->header('Content-Type', $mime)
                ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        }

        // Resolve the storage path from the applicant record based on type.
        if ($type === 'document_sertifikat') {
            $certs = $applicant->document_sertifikat;
            $index = (int) $request->query('index', 0);
            if (!is_array($certs) || !isset($certs[$index])) {
                abort(404);
            }
            $path = $certs[$index];
        } elseif ($type === 'dynamic') {
            $metadata = $applicant->metadata ?? [];
            if (is_string($metadata)) {
                $metadata = json_decode($metadata, true) ?? [];
            }
            $qid = $request->query('qid');
            $path = $metadata['file_uploads'][$qid] ?? null;
        } else {
            $allowed = ['photo_self', 'document_cv', 'document_ijazah', 'document_transcript', 'document_portfolio'];
            if (!in_array($type, $allowed, true)) {
                abort(400);
            }
            $path = $applicant->{$type};
        }

        if (!$path || !Storage::disk('public')->exists($path)) {
            abort(404);
        }

        return Storage::disk('public')->response($path);
    }

    /**
     * Download or stream a document file for a given applicant.
     * GET /api/applicants/{id}/documents/{type}
     * Types: photo_ktp, photo_self, document_cv, document_ijazah, document_sertifikat
     */
    public function downloadDocument(Request $request, string $id, string $type)
    {
        $allowedTypes = ['photo_ktp', 'photo_self', 'document_cv', 'document_ijazah', 'document_sertifikat'];

        if (!in_array($type, $allowedTypes)) {
            return response()->json(['status' => 'error', 'message' => 'Tipe dokumen tidak valid.'], 400);
        }

        $applicant = Applicant::findOrFail($id);
        $value = $applicant->{$type};

        // Handle document_sertifikat which is stored as a JSON array of paths
        if ($type === 'document_sertifikat') {
            if (!is_array($value) || empty($value)) {
                return response()->json(['status' => 'error', 'message' => 'Dokumen sertifikat tidak ditemukan.'], 404);
            }

            $index = (int) $request->query('index', 0);
            if ($index < 0 || $index >= count($value)) {
                return response()->json(['status' => 'error', 'message' => 'Index sertifikat tidak valid.'], 400);
            }

            $path = $value[$index];
        } else {
            $path = $value;
        }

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
     * Get decrypted KTP image for a given applicant.
     * GET /api/applicants/{id}/ktp-image
     */
    public function ktpImage(string $id)
    {
        $applicant = Applicant::findOrFail($id);
        $path = $applicant->photo_ktp;

        if (!$path) {
            return response()->json(['status' => 'error', 'message' => 'KTP tidak ditemukan.'], 404);
        }

        $ktpEncryption = app(\App\Services\KtpEncryptionService::class);
        $decrypted = $ktpEncryption->decrypt($path);

        if (!$decrypted) {
            return response()->json(['status' => 'error', 'message' => 'Gagal membaca file KTP.'], 404);
        }

        // Determine mime type based on file extension from path
        $extension = pathinfo($path, PATHINFO_EXTENSION);
        $mimeType = 'image/jpeg';
        if (in_array(strtolower($extension), ['png'])) $mimeType = 'image/png';
        if (in_array(strtolower($extension), ['webp'])) $mimeType = 'image/webp';

        return response($decrypted, 200)
            ->header('Content-Type', $mimeType)
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    /**
     * Update the status of an applicant.
     * Handled states: 'pending', 'interviewing', 'qualified', 'rejected'
     */
    public function updateStatus(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:pending,interviewing,qualified,rejected',
            'interview_at' => 'nullable|date',
        ]);

        $applicant = Applicant::findOrFail($id);
        $changes = ['status' => $validated['status']];

        // Jadwal hanya dikirim dari popup undangan interview.
        if (!empty($validated['interview_at'])) {
            $changes['interview_at'] = $validated['interview_at'];
        }

        $applicant->update($changes);

        // If rejected, delete KTP for security
        if ($validated['status'] === 'rejected' && $applicant->photo_ktp) {
            $ktpEncryption = app(\App\Services\KtpEncryptionService::class);
            $ktpEncryption->delete($applicant->photo_ktp);
            $applicant->update(['photo_ktp' => null]);
        }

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
     * Delete all uploaded files belonging to an applicant, so they don't
     * accumulate as orphans in storage after the record is removed.
     */
    private function deleteApplicantFiles(Applicant $applicant): void
    {
        $ktpEncryption = app(\App\Services\KtpEncryptionService::class);

        // KTP is encrypted and may live on either disk — let the service handle it.
        if ($applicant->photo_ktp) {
            $ktpEncryption->delete($applicant->photo_ktp);
        }

        // Single-path document/photo fields stored on the public disk.
        $singlePaths = array_filter([
            $applicant->photo_self,
            $applicant->document_cv,
            $applicant->document_ijazah,
            $applicant->document_transcript,
            $applicant->document_portfolio,
        ]);
        foreach ($singlePaths as $path) {
            Storage::disk('public')->delete($path);
        }

        // Sertifikat is an array of paths.
        if (is_array($applicant->document_sertifikat)) {
            foreach ($applicant->document_sertifikat as $path) {
                if ($path) {
                    Storage::disk('public')->delete($path);
                }
            }
        }

        // Dynamic questionnaire file uploads live in metadata.file_uploads.
        $metadata = $applicant->metadata ?? [];
        if (is_string($metadata)) {
            $metadata = json_decode($metadata, true) ?? [];
        }
        foreach (($metadata['file_uploads'] ?? []) as $path) {
            if (is_string($path) && $path !== '') {
                Storage::disk('public')->delete($path);
            }
        }
    }

    /**
     * Delete an applicant and related data.
     */
    public function destroy(string $id): JsonResponse
    {
        $applicant = Applicant::findOrFail($id);

        $this->deleteApplicantFiles($applicant);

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
            $this->deleteApplicantFiles($applicant);
            $applicant->answers()->delete();
            $applicant->delete();
        }

        return response()->json([
            'status' => 'success',
            'message' => count($validated['ids']) . ' data pelamar berhasil dihapus.',
        ]);
    }

    /**
     * Toggle scoring state for a single applicant.
     */
    public function toggleScoring(Request $request, string $id, ScoringService $scoringService): JsonResponse
    {
        $applicant = Applicant::with(['campaign.questions', 'answers'])->findOrFail($id);

        $request->validate([
            'is_scoring_enabled' => 'required|boolean'
        ]);

        $isEnabled = (bool) $request->input('is_scoring_enabled');
        $applicant->is_scoring_enabled = $isEnabled;

        if ($isEnabled) {
            // Calculate score using current parameters
            $answers = $applicant->answers->pluck('answer', 'question_id')->toArray();
            $data = [
                'is_scoring_enabled' => $isEnabled,
                'education' => $applicant->education,
                'experience_years' => $applicant->experience_years,
                'dynamic_answers' => $answers,
                'photo_ktp' => $applicant->photo_ktp,
                'photo_self' => $applicant->photo_self,
                'document_cv' => $applicant->document_cv,
                'document_ijazah' => $applicant->document_ijazah,
                'document_sertifikat' => $applicant->document_sertifikat,
                'document_transcript' => $applicant->document_transcript,
                'document_portfolio' => $applicant->document_portfolio,
                'portfolio_url' => $applicant->portfolio_url,
                'github_url' => $applicant->github_url,
            ];
            $result = $scoringService->calculate($applicant->campaign, $data);
            $applicant->score = $result['total_score'];
            
            $metadata = $applicant->metadata ?? [];
            if (is_string($metadata)) {
                $metadata = json_decode($metadata, true) ?? [];
            }
            $metadata['score_breakdown'] = $result['breakdown'];
            $applicant->metadata = $metadata;
        } else {
            // Reset scoring
            $applicant->score = 0;
            $metadata = $applicant->metadata ?? [];
            if (is_string($metadata)) {
                $metadata = json_decode($metadata, true) ?? [];
            }
            unset($metadata['score_breakdown']);
            $applicant->metadata = $metadata;
        }

        $applicant->save();

        return response()->json([
            'status' => 'success',
            'message' => $isEnabled ? 'Scoring berhasil diaktifkan.' : 'Scoring berhasil dinonaktifkan.',
            'applicant' => $applicant
        ]);
    }
}
