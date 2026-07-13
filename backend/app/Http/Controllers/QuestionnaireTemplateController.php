<?php

namespace App\Http\Controllers;

use App\Models\Campaign;
use App\Models\Question;
use App\Models\QuestionnaireTemplate;
use App\Models\QuestionnaireTemplateItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class QuestionnaireTemplateController extends Controller
{
    /**
     * List all templates.
     */
    public function index(): JsonResponse
    {
        $templates = QuestionnaireTemplate::withCount('items')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'status' => 'success',
            'data'   => $templates,
        ]);
    }

    /**
     * Show a single template with its items.
     */
    public function show(string $id): JsonResponse
    {
        $template = QuestionnaireTemplate::with('items')->findOrFail($id);

        return response()->json([
            'status' => 'success',
            'data'   => $template,
        ]);
    }

    /**
     * Create a new empty template.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'        => 'required|string|max:200',
            'description' => 'nullable|string',
        ]);

        $template = QuestionnaireTemplate::create($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Template berhasil dibuat',
            'data'    => $template,
        ], 201);
    }

    /**
     * Update template metadata.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $template = QuestionnaireTemplate::findOrFail($id);

        $validated = $request->validate([
            'name'        => 'sometimes|string|max:200',
            'description' => 'nullable|string',
            'is_default'  => 'sometimes|boolean',
        ]);

        $template->update($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Template berhasil diperbarui',
            'data'    => $template,
        ]);
    }

    /**
     * Delete a template.
     */
    public function destroy(string $id): JsonResponse
    {
        $template = QuestionnaireTemplate::findOrFail($id);
        $template->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Template berhasil dihapus',
        ]);
    }

    /**
     * Bulk delete templates.
     */
    public function bulkDestroy(Request $request): JsonResponse
    {
        $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'exists:questionnaire_templates,id',
        ]);

        $ids = $request->input('ids');
        QuestionnaireTemplate::whereIn('id', $ids)->delete();

        return response()->json([
            'status'  => 'success',
            'message' => count($ids) . ' template berhasil dihapus',
        ]);
    }

    /**
     * Create a template FROM an existing campaign's questions.
     * POST /api/questionnaire-templates/from-campaign/{campaignId}
     */
    public function fromCampaign(Request $request, string $campaignId): JsonResponse
    {
        $request->validate([
            'name'        => 'required|string|max:200',
            'description' => 'nullable|string',
        ]);

        $campaign  = Campaign::with('questions')->findOrFail($campaignId);
        $questions = $campaign->questions;

        if ($questions->isEmpty()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Kampanye ini belum memiliki pertanyaan.',
            ], 422);
        }

        // Create template
        $template = QuestionnaireTemplate::create([
            'name'        => $request->input('name'),
            'description' => $request->input('description'),
        ]);

        // Map old question IDs to new template item IDs (for preserving parent_id references)
        $idMap = [];

        foreach ($questions as $q) {
            $item = $template->items()->create([
                'parent_item_id' => null, // will be resolved after all items are created
                'question'       => $q->question,
                'type'           => $q->type,
                'options'        => $q->options,
                'logic_rules'    => $q->logic_rules,
                'is_scored'      => $q->is_scored,
                'media_path'     => $q->media_path,
                'layout_type'    => $q->layout_type,
                'weight'         => $q->weight,
                'scoring_rules'  => $q->scoring_rules,
                'sort_order'     => $q->sort_order,
                'step'           => $q->step,
            ]);
            $idMap[$q->id] = $item->id;
        }

        // Resolve parent_item_id references
        foreach ($questions as $q) {
            if ($q->parent_id && isset($idMap[$q->parent_id]) && isset($idMap[$q->id])) {
                QuestionnaireTemplateItem::where('id', $idMap[$q->id])
                    ->update(['parent_item_id' => $idMap[$q->parent_id]]);
            }
        }

        $template->load('items');

        return response()->json([
            'status'  => 'success',
            'message' => "Template berhasil dibuat dari kampanye \"{$campaign->title}\" ({$questions->count()} pertanyaan)",
            'data'    => $template,
        ], 201);
    }

    /**
     * Apply a template TO a campaign (copies template items as campaign questions).
     * POST /api/questionnaire-templates/{id}/apply/{campaignId}
     */
    public function applyToCampaign(Request $request, string $id, string $campaignId): JsonResponse
    {
        $template = QuestionnaireTemplate::with('items')->findOrFail($id);
        $campaign = Campaign::findOrFail($campaignId);

        if ($template->items->isEmpty()) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Template ini belum memiliki pertanyaan.',
            ], 422);
        }

        // Check if campaign already has questions
        $existingCount = $campaign->questions()->count();
        $mode = $request->input('mode', 'append'); // 'append' or 'replace'

        if ($mode === 'append') {
            $existingQuestions = $campaign->questions()->pluck('question')->map(fn($q) => trim(strtolower($q)))->toArray();
            $templateQuestions = $template->items->pluck('question')->map(fn($q) => trim(strtolower($q)))->toArray();
            
            // Collect duplicates checking case-insensitively
            $duplicates = [];
            foreach ($template->items as $item) {
                $trimmedQ = trim(strtolower($item->question));
                if (in_array($trimmedQ, $existingQuestions)) {
                    $duplicates[] = $item->question;
                }
            }
            
            if (!empty($duplicates) && !$request->input('confirm_duplicates', false)) {
                return response()->json([
                    'status' => 'error',
                    'type' => 'duplicate_check',
                    'message' => 'Beberapa pertanyaan dalam template sudah ada di kampanye ini.',
                    'duplicates' => array_values(array_unique($duplicates))
                ], 409); // 409 Conflict
            }
        }

        if ($mode === 'replace') {
            $campaign->questions()->delete();
        }

        // Calculate sort_order offset for append mode
        $sortOffset = ($mode === 'append' && $existingCount > 0)
            ? $campaign->questions()->max('sort_order') + 1
            : 0;

        // Map template item IDs to new question IDs (for parent_id)
        $idMap = [];

        foreach ($template->items as $item) {
            $question = $campaign->questions()->create([
                'parent_id'     => null, // will be resolved after
                'question'      => $item->question,
                'type'          => $item->type,
                'options'       => $item->options,
                'logic_rules'   => $item->logic_rules,
                'is_scored'     => $item->is_scored,
                'media_path'    => $item->media_path,
                'layout_type'   => $item->layout_type,
                'weight'        => $item->weight,
                'scoring_rules' => $item->scoring_rules,
                'sort_order'    => $item->sort_order + $sortOffset,
                'step'          => $item->step,
            ]);
            $idMap[$item->id] = $question->id;
        }

        // Resolve parent_id references
        foreach ($template->items as $item) {
            if ($item->parent_item_id && isset($idMap[$item->parent_item_id]) && isset($idMap[$item->id])) {
                Question::where('id', $idMap[$item->id])
                    ->update(['parent_id' => $idMap[$item->parent_item_id]]);
            }
        }

        return response()->json([
            'status'  => 'success',
            'message' => "Template \"{$template->name}\" berhasil diterapkan ke kampanye \"{$campaign->title}\" ({$template->items->count()} pertanyaan)",
        ]);
    }

    /**
     * Add an item to a template.
     */
    public function storeItem(Request $request, string $templateId): JsonResponse
    {
        $template = QuestionnaireTemplate::findOrFail($templateId);

        $validated = $request->validate([
            'question'       => 'required|string',
            'type'           => 'required|string|max:50',
            'parent_item_id' => 'nullable|exists:questionnaire_template_items,id',
            'options'        => 'nullable|array',
            'logic_rules'    => 'nullable|array',
            'is_scored'      => 'boolean',
            'layout_type'    => 'nullable|string|in:default,split,layered',
            'media_path'     => 'nullable|file|mimes:jpg,jpeg,png,gif,svg|max:5120',
            'weight'         => 'integer|min:0',
            'scoring_rules'  => 'nullable|array',
            'sort_order'     => 'integer|min:0',
            'step'           => 'integer|min:1',
        ]);

        if ($request->hasFile('media_path')) {
            $validated['media_path'] = $request->file('media_path')->store('template_media', 'public');
        }

        $item = $template->items()->create($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Pertanyaan berhasil ditambahkan ke template',
            'data'    => $item,
        ], 201);
    }

    /**
     * Delete an item from a template.
     */
    public function destroyItem(string $templateId, string $itemId): JsonResponse
    {
        $template = QuestionnaireTemplate::findOrFail($templateId);
        $item     = $template->items()->findOrFail($itemId);
        
        if ($item->media_path) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($item->media_path);
        }
        
        $item->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Pertanyaan berhasil dihapus dari template',
        ]);
    }

    /**
     * Update an item in a template.
     */
    public function updateItem(Request $request, string $templateId, string $itemId): JsonResponse
    {
        $template = QuestionnaireTemplate::findOrFail($templateId);
        $item     = $template->items()->findOrFail($itemId);

        $validated = $request->validate([
            'question'       => 'sometimes|string',
            'type'           => 'sometimes|string|max:50',
            'parent_item_id' => 'nullable|exists:questionnaire_template_items,id',
            'options'        => 'nullable|array',
            'logic_rules'    => 'nullable|array',
            'is_scored'      => 'boolean',
            'layout_type'    => 'nullable|string|in:default,split,layered',
            'media_path'     => 'nullable',
            'weight'         => 'sometimes|integer|min:0',
            'scoring_rules'  => 'nullable|array',
            'sort_order'     => 'sometimes|integer|min:0',
            'step'           => 'sometimes|integer|min:1',
        ]);

        if ($request->hasFile('media_path')) {
            $validated['media_path'] = $request->file('media_path')->store('template_media', 'public');
            if ($item->media_path) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete($item->media_path);
            }
        } elseif ($request->has('media_path') && is_null($request->media_path)) {
            if ($item->media_path) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete($item->media_path);
            }
            $validated['media_path'] = null;
        } else {
            unset($validated['media_path']);
        }

        $item->update($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Pertanyaan berhasil diperbarui',
            'data'    => $item,
        ]);
    }

    /**
     * Remove all items for a template.
     */
    public function destroyAllItems(string $templateId): JsonResponse
    {
        $template = QuestionnaireTemplate::findOrFail($templateId);
        
        // Optionally delete media files of items
        foreach ($template->items as $item) {
            if ($item->media_path) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete($item->media_path);
            }
        }
        
        $template->items()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Semua pertanyaan template berhasil dihapus'
        ]);
    }
}

