<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Kategori;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class KategoriController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        abort_unless(
            $request->user()->hasAnyRole(['admin', 'viewer', 'developer']),
            403
        );

        $categories = Kategori::query()
            ->where('is_active', true)
            ->orderBy('nama')
            ->get(['id', 'nama']);

        return ApiResponse::success(
            'Daftar kategori berhasil diambil.',
            ['items' => $categories]
        );
    }
}
