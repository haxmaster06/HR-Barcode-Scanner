<?php

namespace App\Http\Controllers;

use App\Models\Campaign;
use App\Models\Question;
use Illuminate\Http\Request;

class QuestionController extends Controller
{
    /**
     * Display a listing of the questions for a campaign.
     */
    public function index($campaignId)
    {
        $campaign = Campaign::findOrFail($campaignId);
        return response()->json([
            'status' => 'success',
            'data' => $campaign->questions()->orderBy('sort_order')->get()
        ]);
    }

    /**
     * Store a newly created question in storage.
     */
    public function store(Request $request, $campaignId)
    {
        $validated = $request->validate([
            'question' => 'required|string',
            'type' => 'required|string',
            'parent_id' => 'nullable|exists:questions,id',
            'logic_rules' => 'nullable|array',
            'options' => 'nullable|array',
            'is_scored' => 'boolean',
            'weight' => 'integer',
            'layout_type' => 'nullable|string|in:default,split,layered',
            'media_path' => 'nullable|file|mimes:jpg,jpeg,png,gif,svg|max:5120',
            'scoring_rules' => 'nullable|array',
            'sort_order' => 'integer',
            'step' => 'integer',
        ]);

        if ($request->hasFile('media_path')) {
            $validated['media_path'] = $request->file('media_path')->store('question_media', 'public');
        }

        $campaign = Campaign::findOrFail($campaignId);
        
        $question = $campaign->questions()->create($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Pertanyaan berhasil dibuat',
            'data' => $question
        ], 201);
    }

    /**
     * Update the specified question in storage.
     */
    public function update(Request $request, $campaignId, $questionId)
    {
        $validated = $request->validate([
            'question' => 'string',
            'type' => 'string',
            'parent_id' => 'nullable|exists:questions,id',
            'logic_rules' => 'nullable|array',
            'options' => 'nullable|array',
            'is_scored' => 'boolean',
            'weight' => 'integer',
            'layout_type' => 'nullable|string|in:default,split,layered',
            'media_path' => 'nullable', // allow string if unchanged, or file if new upload
            'scoring_rules' => 'nullable|array',
            'sort_order' => 'integer',
            'step' => 'integer',
        ]);

        $campaign = Campaign::findOrFail($campaignId);
        $question = $campaign->questions()->findOrFail($questionId);

        if ($request->hasFile('media_path')) {
            $validated['media_path'] = $request->file('media_path')->store('question_media', 'public');
            // Optional: delete old media if replacing
            if ($question->media_path) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete($question->media_path);
            }
        } elseif ($request->has('media_path') && is_null($request->media_path)) {
            if ($question->media_path) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete($question->media_path);
            }
            $validated['media_path'] = null;
        } else {
            // Keep existing media_path if not provided as file or null
            unset($validated['media_path']);
        }
        
        $question->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Pertanyaan berhasil diperbarui',
            'data' => $question
        ]);
    }

    /**
     * Remove the specified question from storage.
     */
    public function destroy($campaignId, $questionId)
    {
        $campaign = Campaign::findOrFail($campaignId);
        $question = $campaign->questions()->findOrFail($questionId);
        
        $question->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Pertanyaan berhasil dihapus'
        ]);
    }

    /**
     * Reorder questions.
     */
    public function reorder(Request $request, $campaignId)
    {
        $validated = $request->validate([
            'orders' => 'required|array',
            'orders.*.id' => 'required|integer|exists:questions,id',
            'orders.*.sort_order' => 'required|integer',
        ]);

        $campaign = Campaign::findOrFail($campaignId);

        foreach ($validated['orders'] as $order) {
            $campaign->questions()->where('id', $order['id'])->update(['sort_order' => $order['sort_order']]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Urutan pertanyaan berhasil diperbarui'
        ]);
    }

    /**
     * Remove all questions for a campaign.
     */
    public function destroyAll($campaignId)
    {
        $campaign = Campaign::findOrFail($campaignId);
        $campaign->questions()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Semua pertanyaan berhasil dihapus'
        ]);
    }
}
