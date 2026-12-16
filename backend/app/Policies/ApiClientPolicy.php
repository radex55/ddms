<?php

namespace App\Policies;

use App\Models\ApiClient;
use App\Models\User;

class ApiClientPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole('developer');
    }

    public function view(User $user, ApiClient $apiClient): bool
    {
        return $user->hasRole('developer');
    }

    public function create(User $user): bool
    {
        return $user->hasRole('developer');
    }

    public function update(User $user, ApiClient $apiClient): bool
    {
        return $user->hasRole('developer');
    }

    public function delete(User $user, ApiClient $apiClient): bool
    {
        return false;
    }

    public function deleteAny(User $user): bool
    {
        return false;
    }
}
