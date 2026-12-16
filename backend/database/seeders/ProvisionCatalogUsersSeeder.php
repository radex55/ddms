<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class ProvisionCatalogUsersSeeder extends Seeder
{
    public function run(): void
    {
        foreach (['admin', 'viewer', 'developer'] as $role) {
            $prefix = 'CATALOG_'.strtoupper($role);
            $username = env($prefix.'_USERNAME');
            $email = env($prefix.'_EMAIL');
            $password = env($prefix.'_PASSWORD');
            $name = env($prefix.'_NAME');

            if (! $username || ! $email || ! $password || ! $name) {
                continue;
            }

            $user = User::updateOrCreate(
                ['username' => $username],
                [
                    'nama' => $name,
                    'email' => $email,
                    'password' => $password,
                    'is_active' => true,
                ]
            );

            $user->syncRoles([$role]);
        }
    }
}
