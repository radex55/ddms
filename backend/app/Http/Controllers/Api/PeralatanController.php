<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Peralatan;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PeralatanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless(
            $request->user()->hasAnyRole(['admin', 'viewer']),
            403
        );

        $validated = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $peralatan = $this->tenantQuery($request)
            ->with([
                'kategori:id,nama',
                'perangkatDaerah:id,nama',
            ])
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
        abort_unless($request->user()->hasRole('admin'), 403);

        $validated = $request->validate($this->rules($request, true));
        $tenantId = $this->tenantIdForCreate($request, $validated);

        $validated['perangkat_daerah_id'] = $tenantId;

        try {
            $peralatan = Peralatan::create($validated);
        } catch (QueryException $exception) {
            $duplicateResponse = $this->duplicateCodeError($exception);
            if ($duplicateResponse !== null) {
                return $duplicateResponse;
            }

            throw $exception;
        }

        $peralatan->load(['kategori:id,nama', 'perangkatDaerah:id,nama']);

        return ApiResponse::success(
            'Peralatan berhasil ditambahkan.',
            $this->formatPeralatan($peralatan),
            null,
            201
        );
    }

    public function update(Request $request, int $peralatan): JsonResponse
    {
        abort_unless($request->user()->hasRole('admin'), 403);

        $item = $this->tenantQuery($request)->findOrFail($peralatan);
        $validated = $request->validate($this->rules($request, false, $item));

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

        $item->refresh()->load(['kategori:id,nama', 'perangkatDaerah:id,nama']);

        return ApiResponse::success(
            'Peralatan berhasil diperbarui.',
            $this->formatPeralatan($item)
        );
    }

    public function destroy(Request $request, int $peralatan): JsonResponse
    {
        abort_unless($request->user()->hasRole('admin'), 403);

        $item = $this->tenantQuery($request)->findOrFail($peralatan);
        $item->delete();

        return ApiResponse::success('Peralatan berhasil dihapus.');
    }

    private function rules(Request $request, bool $creating, ?Peralatan $item = null): array
    {
        $user = $request->user();
        $globalAdmin = $user->hasRole('admin') && $user->perangkat_daerah_id === null;
        $tenantId = $creating
            ? ($globalAdmin ? $request->input('perangkat_daerah_id') : $user->perangkat_daerah_id)
            : $item?->perangkat_daerah_id;

        $codeRule = Rule::unique('peralatan', 'kode')
            ->where('perangkat_daerah_id', $tenantId);

        if ($item !== null) {
            $codeRule->ignore($item->getKey());
        }

        $rules = [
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
            'perangkat_daerah_id' => $creating && $globalAdmin
                ? ['required', 'integer', 'exists:perangkat_daerah,id']
                : ['prohibited'],
        ];

        return $rules;
    }

    private function tenantIdForCreate(Request $request, array $validated): int
    {
        $user = $request->user();

        if ($user->perangkat_daerah_id !== null) {
            return (int) $user->perangkat_daerah_id;
        }

        abort_unless($user->hasRole('admin'), 403);

        return (int) $validated['perangkat_daerah_id'];
    }

    private function tenantQuery(Request $request): Builder
    {
        $user = $request->user();
        $query = Peralatan::query();

        if ($user->hasRole('admin') && $user->perangkat_daerah_id === null) {
            return $query;
        }

        abort_if($user->perangkat_daerah_id === null, 403);

        return $query->where('perangkat_daerah_id', $user->perangkat_daerah_id);
    }

    private function duplicateCodeError(QueryException $exception): ?JsonResponse
    {
        $sqlState = (string) ($exception->errorInfo[0] ?? $exception->getCode());
        $message = strtolower($exception->getMessage());
        $isUniqueViolation = in_array($sqlState, ['23000', '23505'], true);
        $isTenantCodeIndex = str_contains($message, 'peralatan_tenant_kode_unique')
            || (
                str_contains($message, 'peralatan.perangkat_daerah_id')
                && str_contains($message, 'peralatan.kode')
            );

        if (! $isUniqueViolation || ! $isTenantCodeIndex) {
            return null;
        }

        return ApiResponse::error(
            'Kode peralatan sudah digunakan pada perangkat daerah ini.',
            ['kode' => ['Kode peralatan sudah digunakan pada perangkat daerah ini.']],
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
            'perangkat_daerah' => [
                'id' => $item->perangkatDaerah?->id,
                'nama' => $item->perangkatDaerah?->nama,
            ],
            'perangkat_daerah_id' => $item->perangkat_daerah_id,
            'created_at' => $item->created_at?->toISOString(),
            'updated_at' => $item->updated_at?->toISOString(),
        ];
    }
}
