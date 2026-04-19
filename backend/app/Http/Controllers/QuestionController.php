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
            'data' => $campaign->questions
        ]);
    }

    /**
     * Store a newly created question in storage.
     */
    public function store(Request $request, $campaignId)
    {
        $request->validate([
            'question' => 'required|string',
            'type' => 'required|string', // Support flexible types (date, time, rating, file, etc)
            'parent_id' => 'nullable|exists:questions,id',
            'logic_rules' => 'nullable|array',
            'options' => 'nullable|array',
            'weight' => 'integer',
            'scoring_rules' => 'nullable|array',
            'sort_order' => 'integer',
            'step' => 'integer',
        ]);

        $campaign = Campaign::findOrFail($campaignId);
        
        $question = $campaign->questions()->create($request->all());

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
        $request->validate([
            'question' => 'string',
            'type' => 'string',
            'parent_id' => 'nullable|exists:questions,id',
            'logic_rules' => 'nullable|array',
            'options' => 'nullable|array',
            'weight' => 'integer',
            'scoring_rules' => 'nullable|array',
            'sort_order' => 'integer',
            'step' => 'integer',
        ]);

        $campaign = Campaign::findOrFail($campaignId);
        $question = $campaign->questions()->findOrFail($questionId);
        
        $question->update($request->all());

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
}
