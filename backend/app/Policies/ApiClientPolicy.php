<?php

namespace App\Policies;

use App\Models\ApiClient;
use App\Models\User;

class ApiClientPolicy
{
    public function viewAny(User $user): bool
    {
        return $this->canManage($user);
    }

    public function view(User $user, ApiClient $apiClient): bool
    {
        return $this->canManage($user);
    }

    public function create(User $user): bool
    {
        return $this->canManage($user);
    }

    public function update(User $user, ApiClient $apiClient): bool
    {
        return $this->canManage($user);
    }

    public function delete(User $user, ApiClient $apiClient): bool
    {
        return false;
    }

    public function deleteAny(User $user): bool
    {
        return false;
    }

    private function canManage(User $user): bool
    {
        $roles = $user->getRoleNames();

        return $user->is_active
            && $roles->count() === 1
            && $roles->contains('developer');
    }
}
