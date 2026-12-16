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
            // Perangkat Daerah
            'view perangkat daerah',
            'create perangkat daerah',
            'update perangkat daerah',
            'delete perangkat daerah',

            // Users
            'view users',
            'create users',
            'update users',
            'delete users',

            // Permintaan
            'view all permintaan',
            'view own permintaan',
            'view assigned permintaan',
            'create permintaan',
            'update own permintaan',
            'delete own permintaan',

            // Administrasi permintaan oleh Admin
            'verify permintaan',
            'reject permintaan',
            'set priority',
            'assign developer',

            // Pekerjaan Developer
            'update assigned status',
            'add progress note',

            // Katalog peralatan kantor
            'equipments.view',
            'equipments.create',
            'equipments.update',
            'equipments.delete',

            // Riwayat
            'view riwayat status',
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

        $god = Role::firstOrCreate([
            'name' => 'god',
            'guard_name' => $guard,
        ]);

        $admin = Role::firstOrCreate([
            'name' => 'admin',
            'guard_name' => $guard,
        ]);

        $developer = Role::firstOrCreate([
            'name' => 'developer',
            'guard_name' => $guard,
        ]);

        $operator = Role::firstOrCreate([
            'name' => 'operator',
            'guard_name' => $guard,
        ]);

        $viewer = Role::firstOrCreate([
            'name' => 'viewer',
            'guard_name' => $guard,
        ]);

        /*
        |--------------------------------------------------------------------------
        | GOD
        |--------------------------------------------------------------------------
        | Super administrator.
        | Memiliki seluruh permission sistem.
        */

        $god->givePermissionTo(
            Permission::where('guard_name', $guard)->get()
        );

        /*
        |--------------------------------------------------------------------------
        | ADMIN
        |--------------------------------------------------------------------------
        | Mengelola pengguna dan perangkat daerah.
        | Mengelola proses administrasi permintaan.
        |
        | Tidak mendapatkan permission Developer/Operator.
        | Tidak memiliki permission menghapus riwayat.
        */

        $admin->givePermissionTo([
            'view perangkat daerah',
            'create perangkat daerah',
            'update perangkat daerah',
            'delete perangkat daerah',

            'view users',
            'create users',
            'update users',
            'delete users',

            'view all permintaan',
            'equipments.view',
            'equipments.create',
            'equipments.update',
            'equipments.delete',
            'verify permintaan',
            'reject permintaan',
            'set priority',
            'assign developer',

            'view riwayat status',
        ]);

        /*
        |--------------------------------------------------------------------------
        | DEVELOPER
        |--------------------------------------------------------------------------
        | Hanya mengerjakan permintaan yang ditugaskan kepadanya.
        */

        $developer->givePermissionTo([
            'view assigned permintaan',
            'update assigned status',
            'add progress note',
            'view riwayat status',
        ]);

        /*
        |--------------------------------------------------------------------------
        | OPERATOR
        |--------------------------------------------------------------------------
        | Mengelola permintaan miliknya selama status Diajukan.
        | Melihat permintaan dan riwayat dalam perangkat daerahnya.
        */

        $operator->givePermissionTo([
            'view own permintaan',
            'create permintaan',
            'update own permintaan',
            'delete own permintaan',
            'view riwayat status',
        ]);

        // Katalog hanya boleh dikelola oleh Admin; bersihkan grant katalog saja
        // dari role lain tanpa menyentuh permission modul existing.
        $catalogPermissions = Permission::query()
            ->where('guard_name', $guard)
            ->whereIn('name', [
                'equipments.view',
                'equipments.create',
                'equipments.update',
                'equipments.delete',
            ])
            ->get();

        $developer->revokePermissionTo($catalogPermissions);
        $operator->revokePermissionTo($catalogPermissions);

        $viewer->syncPermissions([
            'equipments.view',
        ]);

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
