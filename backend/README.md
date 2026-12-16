# Backend Laravel

Laravel REST API untuk project SPPPAPD existing dan modul Katalog Peralatan Kantor. Fitur katalog menggunakan pola auth, response, permission, dan tenant middleware yang sudah ada; workflow permintaan tetap dipertahankan.

## Stack

- PHP `^8.5`
- Laravel `^13.17` (lockfile source: 13.46.0)
- Sanctum `^4.0`
- Spatie Laravel Permission `^8.6`
- Filament 5 dan Livewire (dependencies existing)
- MariaDB pada Docker Compose; `.env.example` backend default menggunakan SQLite untuk local Laravel

## Setup

Dari root project, salin `backend/.env.example` menjadi `backend/.env` dan konfigurasi DB. Untuk Docker Compose, DB host harus `mariadb`; database/user/password harus cocok dengan konfigurasi service `mariadb` pada `docker-compose.yml`. Pastikan tidak commit `.env`, tenant token, atau application key.

```sh
docker compose up -d --build
docker compose exec php composer install
docker compose exec php php artisan key:generate
docker compose exec php php artisan migrate --seed
```

Tinjau migration sebelum dijalankan, terutama bila database berisi data. Hindari reset database. `DatabaseSeeder` memuat role/permission existing, perangkat daerah, kategori peralatan, serta user seed existing. Untuk migrasi saja gunakan `php artisan migrate`; untuk seed eksplisit `php artisan db:seed` setelah meninjau dampaknya.

## Authentication dan middleware

- Login API: `POST /api/login`, dilindungi middleware `tenant` dan `throttle:10,1` serta penghitung failed-login internal existing.
- Semua endpoint authenticated berada di middleware `tenant`, `auth:sanctum`, `reject.god`.
- Header `X-Tenant-Token` divalidasi menjadi API Client oleh `ValidateTenantToken`; token ini tidak menggantikan tenant organisasi untuk data katalog.
- REST API menerima Sanctum bearer token. Aplikasi browser memakai Node BFF/session yang menyimpan bearer token di server.
- Unauthorized API response ditangani sebagai JSON. Tenant token/auth failure: 401; permission denial: 403; validation: 422.

## Roles dan permissions katalog

Seeder Spatie menggunakan guard `web` dan menambahkan:

- `equipments.view`
- `equipments.create`
- `equipments.update`
- `equipments.delete`

Role `admin` mendapat seluruh permission katalog. Role `viewer` mendapat `equipments.view` saja. Role `god` tetap menerima semua permission sistem dari seeder existing, tetapi ditolak dari REST API oleh `reject.god`. Role existing `developer` dan `operator` tidak diberi permission katalog; seeder merevoke permission katalog spesifik bila terpasang pada role tersebut. Alias middleware Spatie `permission` didaftarkan pada `bootstrap/app.php`; controller juga memeriksa role agar direct permission tidak memberi Viewer akses mutasi.

Role/permission yang dibuat memakai `firstOrCreate`; grant role yang existing bersifat additive agar permission dari modul lain tidak dicabut. `viewer` diset hanya ke permission baca katalog.

## Multitenancy

Tenant data katalog adalah `perangkat_daerah_id`:

- User tenant-bound hanya mengambil dan memutasi record organisasi sendiri.
- Request user tenant-bound tidak dapat memilih `perangkat_daerah_id` sendiri; server mengikat ke organisasi akun.
- Admin tenant-bound dibatasi ke organisasi sendiri.
- Admin global (role `admin` tanpa perangkat daerah, sebagaimana akun seed existing) dapat membaca seluruh tenant dan memilih perangkat daerah saat membuat record.
- Update tidak memindahkan record antartenant; lookup update/delete menggunakan query tenant-scoped.
- Kode unik pada database dan validasi API dicakup oleh `(perangkat_daerah_id, kode)`.
- Kategori bersifat referensi global, hanya kategori aktif yang diberikan endpoint dropdown.

## Schema dan seeder katalog

- Migration `2026_12_16_000001_create_kategori_table.php`: tabel kategori dengan slug unik dan status aktif.
- Migration `2026_12_16_000002_create_peralatan_table.php`: tabel peralatan dengan FK `kategori_id` dan `perangkat_daerah_id`, kedua FK `restrictOnDelete`, serta unique index per tenant.
- `KategoriSeeder` menggunakan `updateOrCreate` berdasarkan slug.
- `DatabaseSeeder` memanggil `KategoriSeeder` tanpa mengubah tabel existing.

## REST API

Semua endpoint berikut memerlukan tenant token dan Sanctum auth.

| Method | Path | Permission | Keterangan |
|---|---|---|---|
| GET | `/api/kategori` | `equipments.view` | Kategori aktif (`data.items`: id, nama) |
| GET | `/api/peralatan?page=1&per_page=25` | `equipments.view` | Daftar tenant-scoped, pagination |
| POST | `/api/peralatan` | `equipments.create` | Tambah; Admin global wajib mengirim `perangkat_daerah_id` |
| PUT/PATCH | `/api/peralatan/{id}` | `equipments.update` | Update tanpa memindahkan tenant |
| DELETE | `/api/peralatan/{id}` | `equipments.delete` | Hapus langsung |

Request field: `kode`, `nama`, `kategori_id`, `is_active`; `perangkat_daerah_id` hanya untuk create oleh Admin global. Response memakai envelope `ApiResponse` (`success`, `message`, `data`, pagination `meta`). Item menyediakan kategori, status, dan perangkat daerah. Kode duplikat/field invalid menghasilkan 422; race pada unique index juga dipetakan ke error field `kode` 422. ID di luar tenant pada update/delete menghasilkan 404. Category list tersedia agar dropdown frontend dapat mengambil id/nama kategori.

CRUD katalog tidak menggunakan service atau approval workflow permintaan. Filament/Livewire dan alur approval domain permintaan tidak diubah.

## Status verifikasi

Pemeriksaan dilakukan secara statis. PHPUnit, Pest, feature/unit/manual/browser test, migration, seeder, dan server tidak dijalankan sesuai instruksi. PHP/Composer host tidak tersedia; Docker daemon juga tidak aktif, sehingga runtime behavior dan penerapan schema belum diverifikasi.

