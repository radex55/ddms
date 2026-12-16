# 05 — Rencana Implementasi Backend

## File baru

- `app/Models/Kategori.php`, `app/Models/Peralatan.php`
- Migration kategori dan peralatan
- `app/Http/Controllers/Api/KategoriController.php`, `PeralatanController.php`
- Seeder kategori

## File yang disesuaikan

- `routes/api.php`: route katalog berada di authenticated tenant + Sanctum group; permission middleware `equipments.*` untuk baca dan tiap mutasi.
- `bootstrap/app.php`: daftarkan alias middleware Spatie `permission` agar route dapat di-resolve Laravel.
- `app/Http/Controllers/Api/KategoriController.php` dan `PeralatanController.php`: cek role `admin`/`viewer` di controller sebagai defense in depth selain permission middleware.
- `database/seeders/RolePermissionSeeder.php`: permission `equipments.view/create/update/delete`, role Viewer, mapping Admin/Viewer; grant role existing secara additive agar permission custom modul lain tidak dicabut.
- `database/seeders/DatabaseSeeder.php`: panggil seeder kategori.
- `app/Http/Controllers/Api/UserController.php`: izinkan role Viewer dan ikat user Viewer ke perangkat daerah.

## Urutan

1. Tambah schema kategori/peralatan tanpa mengubah tabel existing.
2. Implementasi model relasi dan cast status.
3. Tambah kategori idempotent.
4. Tambah permission Spatie sesuai guard `web`.
5. Implementasi daftar kategori dan peralatan paginated.
6. Implementasi create/update/delete langsung, validasi kategori/status/tenant/kode unik.
7. Terapkan permission dan tenant scope pada seluruh endpoint.
8. Tambah route authenticated dan respons envelope `ApiResponse`.
9. Periksa konsistensi source secara statis saja.

CRUD tidak menggunakan approval. Modul permintaan, policy/service approval, Livewire/Filament, autentikasi, throttle, dan middleware existing tetap dipertahankan.

Catatan environment: PHP/Composer tidak ada pada host dan Docker daemon tidak aktif. Karena itu dependensi/Boost tidak diinstal, migration tidak dijalankan, dan validasi runtime backend belum tersedia.
