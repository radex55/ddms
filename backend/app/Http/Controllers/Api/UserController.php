<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = min(max($request->integer('per_page', 25), 1), 100);
        $search = trim((string) $request->query('q', ''));

        $users = $this->manageableUsers()
            ->when($search !== '', function (Builder $query) use ($search): void {
                $query->where(function (Builder $query) use ($search): void {
                    $query->where('nama', 'like', '%'.$search.'%')
                        ->orWhere('username', 'like', '%'.$search.'%')
                        ->orWhere('email', 'like', '%'.$search.'%');
                });
            })
            ->orderBy('nama')
            ->paginate($perPage);

        return ApiResponse::success(
            'Daftar pengguna berhasil diambil.',
            [
                'items' => $users->getCollection()->map(fn (User $user): array => $this->userData($user))->values(),
                'meta' => [
                    'current_page' => $users->currentPage(),
                    'last_page' => $users->lastPage(),
                    'per_page' => $users->perPage(),
                    'total' => $users->total(),
                ],
            ]
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->rules(true));
        $role = $data['role'];
        unset($data['role']);
        $data['password'] = Hash::make($data['password']);

        $user = User::create($data);
        $user->syncRoles([$role]);

        return ApiResponse::success('Pengguna berhasil ditambahkan.', $this->userData($user), null, 201);
    }

    public function update(Request $request, int $user): JsonResponse
    {
        $target = $this->findManageableUser($user);
        $data = $request->validate($this->rules(false, $target));

        if ($data === []) {
            return ApiResponse::error('Tidak ada perubahan data yang dikirim.', null, 422);
        }

        if ($target->is($request->user())) {
            if (($data['role'] ?? null) !== null && $data['role'] !== 'admin') {
                return ApiResponse::error('Anda tidak dapat mengubah role akun sendiri.', null, 403);
            }
            if (array_key_exists('is_active', $data) && ! $data['is_active']) {
                return ApiResponse::error('Anda tidak dapat menonaktifkan akun sendiri.', null, 403);
            }
        }

        $role = $data['role'] ?? null;
        unset($data['role']);
        if (isset($data['password']) && $data['password'] !== '') {
            $data['password'] = Hash::make($data['password']);
        } else {
            unset($data['password']);
        }

        $target->fill($data)->save();
        if ($role !== null) {
            $target->syncRoles([$role]);
        }

        return ApiResponse::success('Pengguna berhasil diperbarui.', $this->userData($target->refresh()));
    }

    public function destroy(Request $request, int $user): JsonResponse
    {
        $target = $this->findManageableUser($user);

        if ($target->is($request->user())) {
            return ApiResponse::error('Anda tidak dapat menghapus akun sendiri.', null, 403);
        }

        $target->delete();

        return ApiResponse::success('Pengguna berhasil dihapus.');
    }

    private function manageableUsers(): Builder
    {
        return User::query()->whereDoesntHave('roles', fn (Builder $query) => $query->where('name', 'developer'));
    }

    private function findManageableUser(int $id): User
    {
        return $this->manageableUsers()->findOrFail($id);
    }

    private function userData(User $user): array
    {
        return [
            'id' => $user->id,
            'nama' => $user->nama,
            'username' => $user->username,
            'email' => $user->email,
            'role' => $user->getRoleNames()->first(),
            'is_active' => $user->is_active,
            'created_at' => $user->created_at?->toIso8601String(),
        ];
    }

    private function rules(bool $creating, ?User $user = null): array
    {
        return [
            'nama' => [$creating ? 'required' : 'sometimes', 'string', 'max:255'],
            'username' => [
                $creating ? 'required' : 'sometimes',
                'string',
                'max:50',
                Rule::unique('users', 'username')->ignore($user?->getKey()),
            ],
            'email' => [
                $creating ? 'required' : 'sometimes',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user?->getKey()),
            ],
            'password' => [$creating ? 'required' : 'sometimes', 'nullable', 'string', 'min:8', 'max:255'],
            'role' => [$creating ? 'required' : 'sometimes', Rule::in(['admin', 'viewer'])],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
