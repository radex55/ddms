<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kategori;
use App\Support\ApiResponse;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class KategoriController extends Controller
{
    public function index(): JsonResponse
    {
        $categories = Kategori::query()
            ->where('is_active', true)
            ->orderBy('nama')
            ->get(['id', 'nama', 'slug', 'is_active']);

        return ApiResponse::success(
            'Daftar kategori berhasil diambil.',
            ['items' => $categories]
        );
    }

    public function show(Request $request, int $kategori): JsonResponse
    {
        $category = Kategori::query()->findOrFail($kategori);

        abort_if(
            ! $category->is_active && $request->user()->hasRole('viewer'),
            404
        );

        return ApiResponse::success(
            'Detail kategori berhasil diambil.',
            $category->only(['id', 'nama', 'slug', 'is_active'])
        );
    }

    public function store(Request $request): JsonResponse
    {
        $category = Kategori::create($request->validate($this->rules(true)));

        return ApiResponse::success(
            'Kategori berhasil ditambahkan.',
            $category->only(['id', 'nama', 'slug', 'is_active']),
            null,
            201
        );
    }

    public function update(Request $request, int $kategori): JsonResponse
    {
        $category = Kategori::query()->findOrFail($kategori);
        $validated = $request->validate($this->rules(false, $category));

        if ($validated === []) {
            return ApiResponse::error('Tidak ada perubahan data yang dikirim.', null, 422);
        }

        $category->update($validated);

        return ApiResponse::success(
            'Kategori berhasil diperbarui.',
            $category->refresh()->only(['id', 'nama', 'slug', 'is_active'])
        );
    }

    public function destroy(int $kategori): JsonResponse
    {
        $category = Kategori::query()->findOrFail($kategori);

        if ($category->peralatan()->exists()) {
            return ApiResponse::error(
                'Kategori yang masih digunakan peralatan tidak dapat dihapus.',
                null,
                409
            );
        }

        try {
            $category->delete();
        } catch (QueryException $exception) {
            if (in_array((string) ($exception->errorInfo[0] ?? $exception->getCode()), ['23000', '23503'], true)) {
                return ApiResponse::error(
                    'Kategori yang masih digunakan peralatan tidak dapat dihapus.',
                    null,
                    409
                );
            }

            throw $exception;
        }

        return ApiResponse::success('Kategori berhasil dihapus.');
    }

    private function rules(bool $creating, ?Kategori $category = null): array
    {
        $slugRule = Rule::unique('kategori', 'slug');

        if ($category !== null) {
            $slugRule->ignore($category->getKey());
        }

        return [
            'nama' => [$creating ? 'required' : 'sometimes', 'string', 'max:100'],
            'slug' => [$creating ? 'required' : 'sometimes', 'string', 'alpha_dash:ascii', 'max:120', $slugRule],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
