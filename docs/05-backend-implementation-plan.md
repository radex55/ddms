# 05 — Implementasi Backend Aktual

Dokumen ini menjelaskan struktur dan implementasi yang ditemukan pada source Backend. Ini bukan lagi daftar pekerjaan yang belum dimulai.

## Struktur dan alur

- `routes/api.php`: login, logout, `/api/me`, kategori, dan CRUD peralatan.
- `bootstrap/app.php`: alias `tenant`, `client.user`, `catalog.access`; exception API dirender sebagai JSON.
- `app/Http/Middleware/ValidateTenantToken.php`: validasi hash token API Client.
- `app/Http/Middleware/EnsureApiUserContext.php`: validasi role tunggal, status user, purpose client, dan ability Sanctum.
- `app/Http/Middleware/AuthorizeEquipmentAccess.php`: permission untuk jalur BFF vs Developer API.
- `app/Http/Controllers/Api/AuthController.php`: login, token perangkat, logout, data `/me`, login throttle.
- `KategoriController.php`: daftar kategori aktif.
- `PeralatanController.php`: list paginated, create/update/delete, validasi, format response dan duplicate-code race handling.
- `app/Models/Kategori.php`, `Peralatan.php`, `ApiClient.php`, `User.php`: model aktif untuk kategori, peralatan, API client, user.

## Autentikasi dan authorization

`POST /api/login` meminta `X-Tenant-Token`, `username`, `password`, `device_id`, dan optional `device_name`. `AuthController` mengikat login pada purpose client: `frontend_bff` hanya untuk `admin`/`viewer`; `developer_api` hanya untuk `developer`. Token Sanctum diberi ability sesuai purpose. Route protected memerlukan bearer token dan `client.user`.

`catalog.access:view` memeriksa permission `equipments.view` untuk API Client `frontend_bff`; pada client `developer_api` akses baca dan mutasi memerlukan role Developer, ability `developer-api`, dan permission `api.equipments.manage`. Jalur BFF hanya mengizinkan Admin mutasi. Controller mutasi juga memiliki role defense check.

## REST API dan validasi

Kategori aktif berasal dari `GET /api/kategori`. List peralatan memakai `/api/peralatan?page=1&per_page=25`; field validasi katalog adalah `kode` (required on create, max 50, unique global), `nama` (required on create, max 150), `kategori_id` (required on create, existing active category), dan `is_active` boolean. Update memperbolehkan partial input dan meng-ignore kode milik record yang diperbarui ketika mengecek unique. Update tanpa perubahan valid menghasilkan 422.

Create/update langsung menyimpan perubahan tanpa approval. Kegagalan unique index bernama `peralatan_kode_unique` ditangani sebagai 422 pada `errors.kode`. Database belum diuji sehingga kesesuaian perilaku index/runtime belum diketahui.

## Role seeder dan kategori

`RolePermissionSeeder` membuat role `developer`, `admin`, `viewer` dan permission `equipments.view/create/update/delete` serta `api.equipments.manage`. Admin mendapat CRUD katalog, Viewer read-only, Developer mendapat API permission khusus. Grant katalog bersifat additive; role seeder juga menghapus assignment permission katalog yang tidak sesuai.

`KategoriSeeder` mengisi kategori melalui `updateOrCreate` berdasarkan slug. `ProvisionCatalogUsersSeeder` hanya membuat/memperbarui akun apabila username, email, password, dan nama telah diberikan di environment. `DatabaseSeeder` menjalankan tiga seeder tersebut. Seeder tidak dijalankan dalam pekerjaan ini.

## Filament

`BackofficePanelProvider` menetapkan path `/backoffice`. `User::canAccessPanel()` membatasi panel ke user aktif ber-role Developer; `ApiClientResource::canAccess()` mengulangi batas role tersebut. Developer memakai resource API Client; policy menolak delete. Admin dan Viewer tidak boleh masuk Filament. Tidak ada resource CRUD peralatan di Filament.

## Migration

Migration create kategori dan peralatan diikuti migration cleanup `2026_12_17_000001_remove_organization_tenant_and_scope_api_clients.php`. Migration cleanup melepas foreign key/index organisasi dari peralatan dan user, menetapkan unique global pada kode, dan menambah `api_clients.purpose`. Migration tidak dijalankan. Cek risiko duplicate kode dan backup di dokumen 14.