<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $guard = 'web';

        /*
        |--------------------------------------------------------------------------
        | Permissions
        |--------------------------------------------------------------------------
        */

        $permissions = [
            'equipments.view',
            'equipments.create',
            'equipments.update',
            'equipments.delete',
            'api.equipments.manage',
            'users.manage',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate([
                'name' => $permission,
                'guard_name' => $guard,
            ]);
        }

        /*
        |--------------------------------------------------------------------------
        | Roles
        |--------------------------------------------------------------------------
        */

        $admin = Role::firstOrCreate([
            'name' => 'admin',
            'guard_name' => $guard,
        ]);

        $developer = Role::firstOrCreate([
            'name' => 'developer',
            'guard_name' => $guard,
        ]);

        $viewer = Role::firstOrCreate([
            'name' => 'viewer',
            'guard_name' => $guard,
        ]);

        $admin->syncPermissions([
            'equipments.view',
            'equipments.create',
            'equipments.update',
            'equipments.delete',
            'users.manage',
        ]);
        $developer->syncPermissions(['api.equipments.manage']);
        $viewer->syncPermissions(['equipments.view']);

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
