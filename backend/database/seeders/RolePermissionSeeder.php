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

        // Remove only obsolete SPPPAPD role identities.
        Role::query()
            ->where('guard_name', $guard)
            ->whereIn('name', ['god', 'operator'])
            ->delete();

        $catalogPermissions = [
            'equipments.view',
            'equipments.create',
            'equipments.update',
            'equipments.delete',
        ];

        $admin->givePermissionTo($catalogPermissions);
        $developer->givePermissionTo(['api.equipments.manage']);
        $developer->revokePermissionTo($catalogPermissions);
        $viewer->givePermissionTo(['equipments.view']);
        $viewer->revokePermissionTo([
            'equipments.create',
            'equipments.update',
            'equipments.delete',
        ]);

        // Remove only permissions that belonged to retired SPPPAPD modules.
        Permission::query()
            ->where('guard_name', $guard)
            ->whereIn('name', [
                'view perangkat daerah', 'create perangkat daerah', 'update perangkat daerah', 'delete perangkat daerah',
                'view users', 'create users', 'update users', 'delete users',
                'view all permintaan', 'view own permintaan', 'view assigned permintaan', 'create permintaan',
                'update own permintaan', 'delete own permintaan', 'verify permintaan', 'reject permintaan',
                'set priority', 'assign developer', 'update assigned status', 'add progress note',
                'view riwayat status',
            ])
            ->delete();

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
