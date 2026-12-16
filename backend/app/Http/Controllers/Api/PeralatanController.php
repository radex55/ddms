<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Peralatan;
use App\Support\ApiResponse;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PeralatanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $peralatan = Peralatan::query()
            ->with('kategori:id,nama')
            ->orderBy('nama')
            ->paginate((int) ($validated['per_page'] ?? 25));

        return ApiResponse::success(
            'Daftar peralatan berhasil diambil.',
            [
                'items' => collect($peralatan->items())
                    ->map(fn (Peralatan $item) => $this->formatPeralatan($item))
                    ->values(),
            ],
            [
                'current_page' => $peralatan->currentPage(),
                'last_page' => $peralatan->lastPage(),
                'per_page' => $peralatan->perPage(),
                'total' => $peralatan->total(),
            ]
        );
    }

    public function store(Request $request): JsonResponse
    {
        abort_unless(
            $request->user()->hasRole('admin')
                || ($request->user()->hasRole('developer') && $request->user()->can('api.equipments.manage')),
            403
        );

        $validated = $request->validate($this->rules(true));

        try {
            $peralatan = Peralatan::create($validated);
        } catch (QueryException $exception) {
            $duplicateResponse = $this->duplicateCodeError($exception);
            if ($duplicateResponse !== null) {
                return $duplicateResponse;
            }

            throw $exception;
        }

        $peralatan->load('kategori:id,nama');

        return ApiResponse::success(
            'Peralatan berhasil ditambahkan.',
            $this->formatPeralatan($peralatan),
            null,
            201
        );
    }

    public function update(Request $request, int $peralatan): JsonResponse
    {
        abort_unless(
            $request->user()->hasRole('admin')
                || ($request->user()->hasRole('developer') && $request->user()->can('api.equipments.manage')),
            403
        );

        $item = Peralatan::query()->findOrFail($peralatan);
        $validated = $request->validate($this->rules(false, $item));

        if ($validated === []) {
            return ApiResponse::error('Tidak ada perubahan data yang dikirim.', null, 422);
        }

        try {
            $item->update($validated);
        } catch (QueryException $exception) {
            $duplicateResponse = $this->duplicateCodeError($exception);
            if ($duplicateResponse !== null) {
                return $duplicateResponse;
            }

            throw $exception;
        }

        $item->refresh()->load('kategori:id,nama');

        return ApiResponse::success(
            'Peralatan berhasil diperbarui.',
            $this->formatPeralatan($item)
        );
    }

    public function destroy(Request $request, int $peralatan): JsonResponse
    {
        abort_unless(
            $request->user()->hasRole('admin')
                || ($request->user()->hasRole('developer') && $request->user()->can('api.equipments.manage')),
            403
        );

        $item = Peralatan::query()->findOrFail($peralatan);
        $item->delete();

        return ApiResponse::success('Peralatan berhasil dihapus.');
    }

    private function rules(bool $creating, ?Peralatan $item = null): array
    {
        $codeRule = Rule::unique('peralatan', 'kode');

        if ($item !== null) {
            $codeRule->ignore($item->getKey());
        }

        return [
            'kode' => [
                $creating ? 'required' : 'sometimes',
                'string',
                'max:50',
                $codeRule,
            ],
            'nama' => [$creating ? 'required' : 'sometimes', 'string', 'max:150'],
            'kategori_id' => [
                $creating ? 'required' : 'sometimes',
                'integer',
                Rule::exists('kategori', 'id')->where('is_active', true),
            ],
            'is_active' => [$creating ? 'required' : 'sometimes', 'boolean'],
            'perangkat_daerah_id' => ['prohibited'],
        ];
    }

    private function duplicateCodeError(QueryException $exception): ?JsonResponse
    {
        $sqlState = (string) ($exception->errorInfo[0] ?? $exception->getCode());
        $message = strtolower($exception->getMessage());
        $isUniqueViolation = in_array($sqlState, ['23000', '23505'], true);
        $isCodeIndex = str_contains($message, 'peralatan_kode_unique')
            || str_contains($message, 'peralatan.kode');

        if (! $isUniqueViolation || ! $isCodeIndex) {
            return null;
        }

        return ApiResponse::error(
            'Kode peralatan sudah digunakan.',
            ['kode' => ['Kode peralatan sudah digunakan.']],
            422
        );
    }

    private function formatPeralatan(Peralatan $item): array
    {
        return [
            'id' => $item->id,
            'kode' => $item->kode,
            'nama' => $item->nama,
            'kategori' => [
                'id' => $item->kategori?->id,
                'nama' => $item->kategori?->nama,
            ],
            'kategori_id' => $item->kategori_id,
            'is_active' => $item->is_active,
            'created_at' => $item->created_at?->toISOString(),
            'updated_at' => $item->updated_at?->toISOString(),
        ];
    }
}
