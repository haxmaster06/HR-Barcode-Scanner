<?php

namespace App\Http\Controllers;

use App\Models\MessageTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MessageTemplateController extends Controller
{
    /**
     * List all message templates.
     */
    public function index(): JsonResponse
    {
        $templates = MessageTemplate::orderBy('status')
            ->orderByDesc('is_default')
            ->orderBy('name')
            ->get();

        return response()->json([
            'status' => 'success',
            'data'   => $templates,
        ]);
    }

    /**
     * Create a new template.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate($this->rules());
        $validated['created_by'] = $request->user()?->id;

        $template = DB::transaction(function () use ($validated) {
            $template = MessageTemplate::create($validated);
            $this->syncDefault($template);

            return $template;
        });

        return response()->json([
            'status'  => 'success',
            'message' => 'Template pesan berhasil dibuat',
            'data'    => $template,
        ], 201);
    }

    /**
     * Update a template.
     */
    public function update(Request $request, string $id): JsonResponse
    {
        $template = MessageTemplate::findOrFail($id);
        $validated = $request->validate($this->rules(true));

        DB::transaction(function () use ($template, $validated) {
            $template->update($validated);
            $this->syncDefault($template);
        });

        return response()->json([
            'status'  => 'success',
            'message' => 'Template pesan berhasil diperbarui',
            'data'    => $template->fresh(),
        ]);
    }

    /**
     * Delete a template. Menolak kalau ini template terakhir untuk statusnya,
     * supaya tombol status di halaman pelamar tidak pernah kehabisan template.
     */
    public function destroy(string $id): JsonResponse
    {
        $template = MessageTemplate::findOrFail($id);

        if (MessageTemplate::where('status', $template->status)->count() <= 1) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Template ini satu-satunya untuk status tersebut dan tidak bisa dihapus. Buat template pengganti terlebih dahulu.',
            ], 422);
        }

        $wasDefault = $template->is_default;
        $status = $template->status;
        $template->delete();

        // Jangan tinggalkan status tanpa default.
        if ($wasDefault) {
            MessageTemplate::where('status', $status)->orderBy('id')->first()?->update(['is_default' => true]);
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'Template pesan berhasil dihapus',
        ]);
    }

    /**
     * Duplicate a template.
     */
    public function duplicate(Request $request, string $id): JsonResponse
    {
        $template = MessageTemplate::findOrFail($id);

        $copy = $template->replicate();
        $copy->name = mb_substr($template->name . ' (salinan)', 0, 200);
        $copy->is_default = false;
        $copy->created_by = $request->user()?->id;
        $copy->save();

        return response()->json([
            'status'  => 'success',
            'message' => 'Template pesan berhasil diduplikat',
            'data'    => $copy,
        ], 201);
    }

    /**
     * Validation rules. Saat update semua field opsional.
     */
    private function rules(bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';

        return [
            'name'              => $required . '|string|max:200',
            'status'            => $required . '|in:' . implode(',', MessageTemplate::STATUSES),
            'body'              => $required . '|string|max:5000',
            'default_time'      => 'nullable|date_format:H:i',
            'is_default'        => 'sometimes|boolean',
        ];
    }

    /**
     * Pastikan hanya ada satu default per status.
     */
    private function syncDefault(MessageTemplate $template): void
    {
        if (!$template->is_default) {
            return;
        }

        MessageTemplate::where('status', $template->status)
            ->where('id', '!=', $template->id)
            ->update(['is_default' => false]);
    }
}
