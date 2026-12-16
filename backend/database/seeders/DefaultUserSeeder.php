<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DefaultUserSeeder extends Seeder
{
    public function run(): void
    {
        $users = [
            ['nama' => 'System Developer', 'username' => 'developer', 'email' => 'developer@katalog.test', 'password' => 'developer', 'role' => 'developer'],
            ['nama' => 'System Administrator', 'username' => 'admin', 'email' => 'admin@katalog.test', 'password' => 'admin', 'role' => 'admin'],
            ['nama' => 'System Viewer', 'username' => 'viewer', 'email' => 'viewer@katalog.test', 'password' => 'viewer', 'role' => 'viewer'],
        ];

        foreach ($users as $data) {
            $user = User::firstOrNew(['username' => $data['username']]);
            $user->nama = $data['nama'];
            $user->email = $data['email'];
            $user->is_active = true;

            if (! $user->exists || ! Hash::check($data['password'], $user->password)) {
                $user->password = Hash::make($data['password']);
            }

            $user->save();
            $user->syncRoles([$data['role']]);
        }
    }
}
