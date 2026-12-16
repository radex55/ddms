# 02 — Arsitektur yang Ada

Dokumen ini menggambarkan source aplikasi saat ini, bukan arsitektur asumsi.

## Backend Laravel

- Route didefinisikan di `backend/routes/api.php`.
- `POST /api/login` memakai `tenant` dan `throttle:10,1`.
- Route protected memakai `tenant`, `auth:sanctum`, `client.user`; route katalog menambah `catalog.access` dengan action permission.
- `ValidateTenantToken` memvalidasi token API Client dan menempatkan record pada request attribute `tenantClient`.
- `EnsureApiUserContext` memeriksa user aktif, tepat satu role yang dikenali, purpose API Client, serta ability Sanctum.
- `AuthorizeEquipmentAccess` memeriksa permission/role sesuai tujuan client.
- `KategoriController` menyediakan kategori aktif. `PeralatanController` menyediakan list, create, update, delete, validation, response serialization, dan duplicate-code mapping.
- `ApiResponse` membentuk envelope JSON; `bootstrap/app.php` menormalkan exception untuk route API.

## Frontend React/Vite

`core/bootstrap.jsx` memuat `CatalogApp.jsx`. App shell menangani session, login/logout, role `admin`/`viewer`, dan satu halaman katalog. `core/modules/peralatan/pages/default/index.jsx` memakai `api()` same-origin untuk kategori dan daftar, serta form CRUD Admin. Browser tidak menggunakan koneksi database atau bearer token Backend.

## Node.js BFF

`core/server/bff.js` mengelola cookie `catalog.sid` (HttpOnly) dan `catalog.csrf`, session map server-side, origin/CSRF validation, route/method allowlist, role allowlist, serta proxy ke `REST_API`. BFF menambahkan `X-Tenant-Token` dari konfigurasi server dan bearer token Sanctum dari session map. Session disimpan dalam `Map` proses, bukan persistent shared store.

## API Client dan identitas

Model `ApiClient` menyimpan `name`, `client_key`, `token_hash`, `purpose`, status, expiry, audit penggunaan, dan `created_by`. Middleware membandingkan hash `X-Tenant-Token`, memvalidasi purpose/status/expiry. Purpose `frontend_bff` dan `developer_api` membedakan jenis client, sementara Sanctum dan Spatie membedakan pengguna dan haknya.

## Database dan migration

Migration katalog awal membuat kategori dan tabel peralatan; migration berurutan berikutnya menyesuaikan skema final global dan menambah purpose API Client. Source final model tidak memiliki relasi organisasi pada katalog. Database aktual tidak diperiksa, sehingga status migration dan data existing `NOT VERIFIED`.

## Filament

`BackofficePanelProvider` menggunakan path `/backoffice`. `User::canAccessPanel()` membatasi akses ke user aktif dengan role `developer`. Resource `ApiClientResource` juga memeriksa role Developer; action delete ditolak oleh policy. Panel masih mendaftarkan Dashboard dan widget akun/informasi. Tidak ada resource Filament untuk CRUD peralatan; Admin memakai Frontend, Viewer hanya membaca.

## Deployment

Compose menghubungkan Node Frontend ke Nginx (`REST_API=http://nginx`), Nginx ke PHP-FPM, serta PHP ke MariaDB. Service Frontend memakai port 5173 (juga 3000 dipetakan) dan Nginx port 8000. `.env` Backend harus disesuaikan sendiri; Compose tidak menjalankan migration/seeder.