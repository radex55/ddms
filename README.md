# Aplikasi Katalog Peralatan Kantor

Aplikasi untuk melihat dan mengelola katalog peralatan kantor. Backend Laravel menyediakan REST API dan panel Filament terbatas; Frontend React/Vite menggunakan Node.js BFF sebagai perantara ke API.

## Fitur utama

- Admin dan Viewer login melalui Frontend.
- Admin dapat melihat, menambah, mengubah, dan menghapus peralatan melalui BFF.
- Viewer hanya dapat melihat daftar peralatan melalui Frontend.
- Developer menggunakan REST API dengan API Client ber-purpose `developer_api` dan mengelola API Client melalui `/backoffice`.
- Kategori memiliki nama, slug, dan status aktif; data awal disediakan oleh seeder.
- Kode peralatan unik secara global. Tidak ada approval workflow atau halaman detail terpisah pada Frontend.

## Teknologi

- Backend: PHP `^8.5`, Laravel `^13.17`, Sanctum, Spatie Laravel Permission, Filament 5.
- Frontend: React 19, Vite, Node.js BFF.
- Infrastruktur: Docker Compose, Nginx, PHP-FPM, MariaDB, Node.js.

## Arsitektur

```text
Admin/Viewer di Browser
  -> React/Vite (same-origin HTTP)
  -> Node.js BFF (session HttpOnly, CSRF, origin dan route/role gate)
  -> Laravel REST API (X-Tenant-Token + Sanctum + Spatie Permission)
  -> Eloquent
  -> MariaDB

Developer
  -> REST API dengan API Client purpose developer_api dan token Sanctum
  -> Filament /backoffice untuk pengelolaan API Client
```

`X-Tenant-Token` adalah identitas client komunikasi Frontend/Backend atau integrasi API; token tersebut bukan identitas pengguna dan bukan permission resource. Backend memvalidasi token API Client, pengguna/token Sanctum, purpose client, role, dan permission secara terpisah. BFF menyimpan bearer token Backend dalam memory/session map server-side; browser tidak menerima bearer token Backend dan tidak mengakses database.

## Role dan hak akses

| Kemampuan | Developer | Admin | Viewer |
|---|---|---|---|
| Login Frontend | Tidak | Ya | Ya |
| Melihat katalog melalui Frontend | Tidak | Ya | Ya |
| CRUD melalui Frontend | Tidak | Ya | Tidak |
| REST API | Ya, sesuai permission dan client `developer_api` | Melalui BFF | Melalui BFF |
| `/backoffice` | Ya | Tidak | Tidak |
| Mengelola API Client di Filament | Ya | Tidak | Tidak |

Role aplikasi: `developer`, `admin`, `viewer`. Permission katalog: `equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete`. Developer menggunakan permission API terpisah `api.equipments.manage`, bukan permission Admin. Pemeriksaan `/backoffice` juga ditegakkan oleh `User::canAccessPanel()` di Backend.

## Data dan API

Tabel katalog akhir yang dituju:

- `kategori`: `id`, `nama`, `slug`, `is_active`, timestamps.
- `peralatan`: `id`, `kategori_id`, `kode`, `nama`, `is_active`, timestamps.

`kategori_id` memiliki foreign key ke kategori; `kode` memiliki unique index global. Route katalog:

| Method | Path | Akses |
|---|---|---|
| GET | `/api/kategori` | Admin/Viewer melalui BFF; Developer dengan client API Developer |
| GET | `/api/peralatan?page=1&per_page=25` | Admin/Viewer melalui BFF; Developer dengan client API Developer |
| POST | `/api/peralatan` | Admin melalui BFF; Developer dengan client API Developer |
| PUT/PATCH | `/api/peralatan/{id}` | Admin melalui BFF; Developer dengan client API Developer |
| DELETE | `/api/peralatan/{id}` | Admin melalui BFF; Developer dengan client API Developer |

Tidak ada route `GET /api/peralatan/{id}` saat ini; form edit menggunakan record dari daftar. API mengembalikan envelope `success`, `message`, `data`, dan `errors`. Kode duplikat menghasilkan 422 pada field `kode`.

## Filament `/backoffice`

URL panel adalah `/backoffice`. Hanya user aktif dengan role `developer` yang lolos `User::canAccessPanel()`. Admin dan Viewer tidak diizinkan masuk. Resource yang dipertahankan adalah API Client; Filament bukan jalur CRUD peralatan untuk Admin. Admin mengelola katalog di Frontend melalui BFF.

## Struktur repository

- `backend/`: Laravel REST API, autentikasi, model, controller, middleware, migrations, seeders, dan Filament.
- `frontend/`: React/Vite, halaman katalog, API helper, Node.js BFF, serta theme.
- `docker/`: Dockerfile PHP dan konfigurasi Nginx.
- `docker-compose.yml`: service Nginx, PHP-FPM, MariaDB, dan Frontend.
- `docs/`: dokumentasi aplikasi, desain, kontrak API, audit statis, dan handover.

## Environment dan cara menjalankan

Jangan commit `.env`, application key, password, atau token. Backend `.env.example` memakai SQLite; konfigurasi Backend untuk Docker harus diarahkan ke service MariaDB sesuai `docker-compose.yml`. BFF memerlukan konfigurasi server-only:

- `REST_API`: URL Laravel, `http://nginx` dalam Compose.
- `TOKEN_TENANT` (kode juga menerima fallback `TENANT_TOKEN`): token API Client ber-purpose `frontend_bff`.
- `PUBLIC_ORIGIN`/`PUBLIC_ORIGINS`, `TRUST_PROXY`, `PORT`, dan `HOST` sesuai topologi.

Contoh alur development dari root, setelah konfigurasi environment ditinjau:

```sh
docker compose up -d --build
docker compose exec php composer install
```

Compose menjalankan Frontend pada port 5173 dan Nginx pada port 8000; MariaDB diekspos di port 3307. Service PHP tidak menjalankan migration atau seeder secara otomatis. Tinjau `docs/14-legacy-cleanup-and-migration-plan.md`, buat backup, dan periksa risiko unique kode sebelum menjalankan migration/seeder di database existing.

Untuk mode host, Frontend memakai `npm run dev` dari folder `frontend/`. Mode produksi memerlukan bundle Vite di `frontend/public`; `prod.js` berhenti jika `public/index.html` belum tersedia. Tidak ada build yang dijalankan saat dokumentasi ini ditulis.

## Dokumentasi

- `backend/README.md`: Backend, autentikasi, role, database, API, dan Filament.
- `frontend/README.md`: React, BFF, session, CSRF, serta konfigurasi Frontend.
- `docs/01-project-analysis.md` sampai `docs/04-database-design.md`: tujuan, arsitektur, dan data.
- `docs/05-backend-implementation-plan.md`, `docs/06-frontend-implementation-plan.md`: implementasi aktual lintas stack.
- `docs/07-api-contract.md`, `docs/08-authorization-and-multitenancy.md`: endpoint, permission, API Client, dan tenant komunikasi.
- `docs/09-implementation-progress.md`, `docs/10-change-log.md`: status dan perubahan.
- `docs/11-backend-static-audit.md`, `docs/12-full-stack-static-audit.md`: temuan statis dan gap.
- `docs/13-project-handover.md`, `docs/14-legacy-cleanup-and-migration-plan.md`: panduan developer dan migrasi.
- `docs/intruksi-aplikasi.md`: ringkasan panduan kerja proyek saat ini.

## Batas verifikasi

Dokumentasi ini didasarkan pada pembacaan source. Tidak ada test, lint, build, HTTP/API request, migration, seeder, atau akses database yang dijalankan. Runtime, state database existing, tampilan browser, dan konfigurasi deployment tetap `NOT VERIFIED`; dokumentasi ini bukan klaim production-ready.