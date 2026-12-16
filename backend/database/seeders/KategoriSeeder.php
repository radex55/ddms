<?php

namespace Database\Seeders;

use App\Models\Kategori;
use Illuminate\Database\Seeder;

class KategoriSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['slug' => 'alat-tulis-kantor', 'nama' => 'Alat Tulis Kantor'],
            ['slug' => 'komputer-dan-aksesori', 'nama' => 'Komputer dan Aksesori'],
            ['slug' => 'perangkat-jaringan', 'nama' => 'Perangkat Jaringan'],
            ['slug' => 'mesin-kantor', 'nama' => 'Mesin Kantor'],
            ['slug' => 'furnitur-kantor', 'nama' => 'Furnitur Kantor'],
            ['slug' => 'perangkat-elektronik', 'nama' => 'Perangkat Elektronik'],
        ];

        foreach ($categories as $category) {
            Kategori::updateOrCreate(
                ['slug' => $category['slug']],
                [...$category, 'is_active' => true]
            );
        }
    }
}
