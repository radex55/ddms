# 02 — Arsitektur Existing

## Backend

Laravel mengelompokkan API di `backend/routes/api.php`. Login berada dalam middleware `tenant` dan `throttle:10,1`. Route terautentikasi berada dalam `tenant`, `auth:sanctum`, dan `reject.god`. API menggunakan controller per domain, `ApiResponse` untuk envelope JSON, policy/gate, serta service layer untuk aturan permintaan.

`ValidateTenantToken` memeriksa hash `X-Tenant-Token`, mengambil `ApiClient`, dan menyimpan objek tersebut sebagai request attribute `tenantClient`. Tabel API client tidak memuat foreign key organisasi, sehingga token tersebut tidak diperlakukan sebagai tenant data katalog.

`User` menggunakan Sanctum dan Spatie `HasRoles`, serta mempunyai relasi nullable ke `PerangkatDaerah`. Permission existing menggunakan guard `web`; Spatie teams nonaktif. Login dilindungi throttling yang sudah ada. Permission dan role existing disimpan melalui seeder idempotent.

## Frontend dan integrasi

React memulai aplikasi dari `core/bootstrap.jsx`; router pathname internal di `core/helpers/routes.js`; shell dan navigasi berada di `core/modules/commons/app/App.jsx`. API helper menggunakan `fetch` same-origin ke BFF dan menormalisasi error HTTP/validasi. BFF memvalidasi origin/CSRF, mengelola cookie sesi, menyimpan bearer token upstream di server, mengirim token tenant dari konfigurasi server, dan meneruskan route yang di-allowlist saja.

Frontend tidak mengakses database. Layout, form, searchable select, toast, responsivitas, dan pagination existing dapat digunakan ulang.

## Domain dan approval

Domain saat ini adalah pengguna, perangkat daerah, dan permintaan. Permintaan memiliki workflow draft, submit, verify/reject, assignment, progress, complete, dan riwayat. Workflow tersebut dipakai modul lain; CRUD katalog baru harus langsung menyimpan perubahan setelah authorization backend tanpa menggunakan workflow permintaan.

## Infrastruktur

Compose memuat Nginx → PHP-FPM → Laravel dan MariaDB, serta frontend Node/BFF yang mengakses service Nginx. Source backend/frontend bind-mounted; vendor dan node_modules menggunakan named volume; data database menggunakan named volume. Tidak ada perubahan infrastruktur yang diperlukan untuk endpoint katalog.
