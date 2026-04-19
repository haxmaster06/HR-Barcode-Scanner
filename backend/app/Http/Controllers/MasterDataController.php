<?php

namespace App\Http\Controllers;

use App\Models\EducationLevel;
use App\Models\JobTitle;
use App\Models\Position;
use App\Models\Skill;
use App\Models\Department;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MasterDataController extends Controller
{
    // ================================================================
    //  EDUCATION LEVELS
    // ================================================================

    public function educationIndex(Request $request): JsonResponse
    {
        $query = EducationLevel::query();

        if ($request->filled('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        if ($request->has('level')) {
            $query->where('level', $request->level);
        }

        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        $data = $query->orderBy('level')->paginate($request->get('per_page', 10));
        return response()->json(['status' => 'success', 'data' => $data]);
    }

    public function educationStore(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'  => 'required|string|max:100|unique:education_levels,name',
            'level' => 'required|integer|min:0',
        ]);

        $item = EducationLevel::create($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Data pendidikan berhasil ditambahkan',
            'data'    => $item,
        ], 201);
    }

    public function educationUpdate(Request $request, string $id): JsonResponse
    {
        $item = EducationLevel::findOrFail($id);

        $validated = $request->validate([
            'name'      => 'sometimes|string|max:100|unique:education_levels,name,' . $id,
            'level'     => 'sometimes|integer|min:0',
            'is_active' => 'sometimes|boolean',
        ]);

        $item->update($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Data pendidikan berhasil diperbarui',
            'data'    => $item,
        ]);
    }

    public function educationDestroy(string $id): JsonResponse
    {
        $item = EducationLevel::findOrFail($id);
        $item->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Data pendidikan berhasil dihapus',
        ]);
    }

    public function educationBulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:education_levels,id',
        ]);

        EducationLevel::whereIn('id', $validated['ids'])->delete();

        return response()->json([
            'status'  => 'success',
            'message' => count($validated['ids']) . ' data pendidikan berhasil dihapus',
        ]);
    }

    // ================================================================
    //  JOB TITLES
    // ================================================================

    public function jobTitleIndex(Request $request): JsonResponse
    {
        $query = JobTitle::query();

        if ($request->filled('search')) {
            $query->where(function($q) use ($request) {
                $q->where('name', 'like', '%' . $request->search . '%')
                  ->orWhere('description', 'like', '%' . $request->search . '%');
            });
        }

        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        $data = $query->orderBy('name')->paginate($request->get('per_page', 10));
        return response()->json(['status' => 'success', 'data' => $data]);
    }

    public function jobTitleStore(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'        => 'required|string|max:150|unique:job_titles,name',
            'description' => 'nullable|string',
        ]);

        $item = JobTitle::create($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Jabatan berhasil ditambahkan',
            'data'    => $item,
        ], 201);
    }

    public function jobTitleUpdate(Request $request, string $id): JsonResponse
    {
        $item = JobTitle::findOrFail($id);

        $validated = $request->validate([
            'name'        => 'sometimes|string|max:150|unique:job_titles,name,' . $id,
            'description' => 'nullable|string',
            'is_active'   => 'sometimes|boolean',
        ]);

        $item->update($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Jabatan berhasil diperbarui',
            'data'    => $item,
        ]);
    }

    public function jobTitleDestroy(string $id): JsonResponse
    {
        $item = JobTitle::findOrFail($id);
        $item->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Jabatan berhasil dihapus',
        ]);
    }

    public function jobTitleBulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:job_titles,id',
        ]);

        JobTitle::whereIn('id', $validated['ids'])->delete();

        return response()->json([
            'status'  => 'success',
            'message' => count($validated['ids']) . ' jabatan berhasil dihapus',
        ]);
    }

    // ================================================================
    //  POSITIONS
    // ================================

    public function positionIndex(Request $request): JsonResponse
    {
        $query = Position::query();

        if ($request->filled('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('department')) {
            $query->where('department', $request->department);
        }

        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        $data = $query->orderBy('department')->orderBy('name')->paginate($request->get('per_page', 10));
        return response()->json(['status' => 'success', 'data' => $data]);
    }

    public function positionStore(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'       => 'required|string|max:200|unique:positions,name',
            'department' => 'nullable|string|max:100',
        ]);

        $item = Position::create($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Posisi berhasil ditambahkan',
            'data'    => $item,
        ], 201);
    }

    public function positionUpdate(Request $request, string $id): JsonResponse
    {
        $item = Position::findOrFail($id);

        $validated = $request->validate([
            'name'       => 'sometimes|string|max:200|unique:positions,name,' . $id,
            'department' => 'nullable|string|max:100',
            'is_active'  => 'sometimes|boolean',
        ]);

        $item->update($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Posisi berhasil diperbarui',
            'data'    => $item,
        ]);
    }

    public function positionDestroy(string $id): JsonResponse
    {
        $item = Position::findOrFail($id);
        $item->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Posisi berhasil dihapus',
        ]);
    }

    public function positionBulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:positions,id',
        ]);

        Position::whereIn('id', $validated['ids'])->delete();

        return response()->json([
            'status'  => 'success',
            'message' => count($validated['ids']) . ' posisi berhasil dihapus',
        ]);
    }

    // ================================================================
    //  SKILLS
    // ================================================================

    public function skillIndex(Request $request): JsonResponse
    {
        $query = Skill::query();

        if ($request->filled('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('category')) {
            $query->where('category', $request->category);
        }

        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        $data = $query->orderBy('category')->orderBy('name')->paginate($request->get('per_page', 10));
        return response()->json(['status' => 'success', 'data' => $data]);
    }

    public function skillStore(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name'       => 'required|string|max:150|unique:skills,name',
            'category'   => 'nullable|string|max:100',
        ]);

        $item = Skill::create($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Skill berhasil ditambahkan',
            'data'    => $item,
        ], 201);
    }

    public function skillUpdate(Request $request, string $id): JsonResponse
    {
        $item = Skill::findOrFail($id);

        $validated = $request->validate([
            'name'       => 'sometimes|string|max:150|unique:skills,name,' . $id,
            'category'   => 'nullable|string|max:100',
            'is_active'  => 'sometimes|boolean',
        ]);

        $item->update($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Skill berhasil diperbarui',
            'data'    => $item,
        ]);
    }

    public function skillDestroy(string $id): JsonResponse
    {
        $item = Skill::findOrFail($id);
        $item->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Skill berhasil dihapus',
        ]);
    }

    public function skillBulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:skills,id',
        ]);

        Skill::whereIn('id', $validated['ids'])->delete();

        return response()->json([
            'status'  => 'success',
            'message' => count($validated['ids']) . ' skill berhasil dihapus',
        ]);
    }

    public function skillCategories(): JsonResponse
    {
        $categories = Skill::whereNotNull('category')
            ->where('category', '!=', '')
            ->distinct()
            ->orderBy('category')
            ->pluck('category');

        return response()->json(['status' => 'success', 'data' => $categories]);
    }

    public function educationLevelsList(): JsonResponse
    {
        $levels = EducationLevel::distinct()
            ->orderBy('level')
            ->pluck('level');

        return response()->json(['status' => 'success', 'data' => $levels]);
    }

    // ================================================================
    //  DEPARTMENTS
    // ================================================================

    public function departmentIndex(Request $request): JsonResponse
    {
        $query = Department::query();

        if ($request->filled('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        if ($request->has('is_active')) {
            $query->where('is_active', filter_var($request->is_active, FILTER_VALIDATE_BOOLEAN));
        }

        $data = $query->orderBy('name')->paginate($request->get('per_page', 50));
        return response()->json(['status' => 'success', 'data' => $data]);
    }

    public function departmentStore(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100|unique:departments,name',
        ]);

        $item = Department::create($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Department berhasil ditambahkan',
            'data'    => $item,
        ], 201);
    }

    public function departmentUpdate(Request $request, $id): JsonResponse
    {
        $item = Department::findOrFail($id);
        $validated = $request->validate([
            'name'      => 'string|max:100|unique:departments,name,' . $id,
            'is_active' => 'boolean',
        ]);

        $item->update($validated);

        return response()->json([
            'status'  => 'success',
            'message' => 'Department berhasil diperbarui',
            'data'    => $item,
        ]);
    }

    public function departmentDestroy($id): JsonResponse
    {
        $item = Department::findOrFail($id);
        $item->delete();

        return response()->json([
            'status'  => 'success',
            'message' => 'Department berhasil dihapus',
        ]);
    }

    public function departmentBulkDestroy(Request $request): JsonResponse
    {
        $validated = $request->validate(['ids' => 'required|array']);
        Department::whereIn('id', $validated['ids'])->delete();

        return response()->json([
            'status'  => 'success',
            'message' => count($validated['ids']) . ' department berhasil dihapus',
        ]);
    }

    public function positionDepartments(): JsonResponse
    {
        $departments = Department::where('is_active', true)
            ->orderBy('name')
            ->pluck('name');

        return response()->json(['status' => 'success', 'data' => $departments]);
    }
}
