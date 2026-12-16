# Backend — Aplikasi Katalog Peralatan Kantor

Backend adalah aplikasi Laravel REST API dan panel Filament pada `backend/`. Source manifest menyatakan PHP `^8.5`, Laravel `^13.17`, Sanctum `^4`, Spatie Laravel Permission `^8`, dan Filament 5. Konfigurasi dependency juga masih mencantumkan Filament Shield dan Media Library; kebutuhan runtime kedua package tersebut belum ditinjau ulang dalam task dokumentasi ini.

## Tanggung jawab

- REST API untuk autentikasi, kategori, dan CRUD katalog peralatan.
- Validasi payload dan otorisasi di Backend.
- Validasi identitas API Client melalui `X-Tenant-Token`.
- Penyediaan panel `/backoffice` khusus Developer untuk mengelola API Client.
- MariaDB melalui Docker Compose atau koneksi database yang dikonfigurasi di `.env`.

## Authentication dan API Client

Semua route API memerlukan `X-Tenant-Token`; route terautentikasi juga memerlukan Sanctum bearer token. `ValidateTenantToken` melakukan hash SHA-256 atas token, mencari API Client, memeriksa `is_active`, expiry dan purpose, lalu menyimpan client ke atribut request `tenantClient`.

API Client purpose yang diterima:

- `frontend_bff`: komunikasi BFF. Login hanya menerima role `admin` atau `viewer`; token Sanctum diberi ability `frontend-bff`.
- `developer_api`: komunikasi integrasi Developer. Login hanya menerima role `developer`; token Sanctum diberi ability `developer-api`.

Tiga pemeriksaan berbeda harus dipenuhi: identitas pengguna dan role, API Client purpose/token `X-Tenant-Token`, serta permission/ability atas resource. `X-Tenant-Token` tidak menggantikan autentikasi pengguna.

Route protected memakai `tenant`, `auth:sanctum`, dan `client.user`. Route katalog memakai `catalog.access:{view|create|update|delete}`. API login memakai `tenant` dan `throttle:10,1`; AuthController juga menerapkan penghitung kegagalan akun (lima kegagalan memicu lock 24 jam) dan token Sanctum berlaku 30 hari menurut source.

## Role dan permission

Role aplikasi yang dibuat oleh `RolePermissionSeeder`: `developer`, `admin`, `viewer`.

| Role | Permission |
|---|---|
| `admin` | `equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete` |
| `viewer` | `equipments.view` |
| `developer` | `api.equipments.manage` untuk akses katalog melalui API client `developer_api` |

`RolePermissionSeeder` memakai guard `web`, `firstOrCreate` untuk permission/role, grant additive, dan revoke permission katalog yang membatasi Viewer/Developer. Existing database belum diperiksa; jumlah role dan assignment aktual belum dapat dipastikan dari source.

## REST API

`routes/api.php` mendefinisikan:

| Method | Path | Keterangan |
|---|---|---|
| POST | `/api/login` | Login melalui API Client yang sesuai purpose |
| POST | `/api/logout` | Revoke current Sanctum token |
| GET | `/api/me` | User terautentikasi |
| GET | `/api/kategori` | Kategori aktif (`data.items`: `id`, `nama`) |
| GET | `/api/peralatan?page=1&per_page=25` | Daftar paginated, `data.items` dan `data.meta` |
| POST | `/api/peralatan` | Buat peralatan |
| PUT/PATCH | `/api/peralatan/{id}` | Update langsung |
| DELETE | `/api/peralatan/{id}` | Hapus langsung |

Tidak ada GET detail `/api/peralatan/{id}`. Payload mutasi memuat `kode`, `nama`, `kategori_id`, `is_active`. Backend memvalidasi kode unik global, kategori aktif, nama, dan status. Key payload organisasi yang tidak didukung dinyatakan `prohibited`. Update mengabaikan record itu sendiri saat pengecekan unique kode. Unique-index collision dipetakan ke 422 pada `errors.kode`.

Envelope standar dibuat oleh `ApiResponse`: `success`, `message`, optional `data`, dan optional `errors`. Metadata pagination berada di `data.meta`. Exception API dipetakan ke JSON pada `bootstrap/app.php`.

## Database dan seeder

Skema final setelah seluruh migration diterapkan:

- `kategori`: BIGINT `id`, `nama` VARCHAR(100), `slug` VARCHAR(120) unique, `is_active` boolean default true, timestamps.
- `peralatan`: BIGINT `id`, `kategori_id` foreign key restrict delete, `kode` VARCHAR(50) unique global, `nama` VARCHAR(150), `is_active` boolean default true, timestamps.
- `api_clients`: memiliki identitas, hash token, state/expiry/audit; migration lanjutan menambahkan `purpose` VARCHAR(32) default `frontend_bff`.

Migration create peralatan yang lebih awal masih mencatat foreign key/index organisasi. Migration `2026_12_17_000001_remove_organization_tenant_and_scope_api_clients.php` menghapus binding tersebut dan membuat unique global pada `kode`. Jangan menjalankan migration terhadap data existing sebelum memeriksa tabrakan kode dan menyiapkan backup; rincian ada di `../docs/14-legacy-cleanup-and-migration-plan.md`.

`KategoriSeeder` memakai `updateOrCreate` berdasarkan slug dan mengaktifkan kategori seed. `DatabaseSeeder` menjalankan `RolePermissionSeeder`, `KategoriSeeder`, lalu `ProvisionCatalogUsersSeeder`. Seeder akun hanya melakukan provisioning jika seluruh `CATALOG_<ROLE>_USERNAME`, `_EMAIL`, `_PASSWORD`, dan `_NAME` tersedia; tidak ada nilai credential yang disediakan oleh dokumentasi ini.

Tidak ada migration/seeder yang dijalankan dalam pekerjaan dokumentasi ini.

## Filament `/backoffice`

Panel didefinisikan di `BackofficePanelProvider` dengan path `/backoffice`. Akses panel ditegakkan oleh `User::canAccessPanel()` dan hanya user aktif ber-role `developer` yang lolos; `ApiClientResource::canAccess()` juga memeriksa role Developer. Admin dan Viewer tidak dapat menggunakan panel.

Developer menggunakan Filament untuk membuat, melihat, mengubah, mengaktifkan/menonaktifkan, atau merotasi API Client sesuai action/resource yang tersedia. Token plaintext ditampilkan hanya melalui notifikasi saat pembuatan/rotasi; model menyimpan hash token. Policy menolak delete API Client. Filament bukan UI CRUD peralatan bagi Admin: Admin mengelola data melalui Frontend/BFF; Viewer hanya membaca melalui Frontend.

## Konfigurasi dan deployment

`backend/.env.example` default ke SQLite. Docker Compose menyediakan MariaDB, tetapi `.env` Backend harus menunjuk ke service/database yang benar. Simpan `APP_KEY`, password, dan token hanya pada environment yang sesuai; jangan commit `.env`.

Source-only setup references:

```sh
docker compose up -d --build
docker compose exec php composer install
```

Key generation, migration, dan seeder harus dilakukan hanya setelah konfigurasi dan dampak data ditinjau serta Owner menyetujui deployment. Perintah-perintah tersebut tidak dijalankan dalam sesi dokumentasi ini.

## Status

Model, route, controller, permission middleware, migration, seeder, Filament authorization, dan kontrak response telah ditinjau dari source. Runtime auth, permission rows, database schema/data, dan deployment `NOT VERIFIED`.