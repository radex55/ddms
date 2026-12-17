# Aplikasi Katalog Peralatan Kantor

Aplikasi untuk melihat dan mengelola katalog peralatan kantor. Backend Laravel menyediakan REST API dan panel Filament terbatas; Frontend React/Vite menggunakan Node.js BFF sebagai perantara ke API.

## Fitur utama

- Admin dan Viewer login melalui Frontend.
- Admin dapat mengelola katalog peralatan dan akun Admin/Viewer melalui Frontend/BFF.
- Viewer hanya dapat melihat daftar peralatan melalui Frontend; tidak dapat membuka atau memakai endpoint pengelolaan pengguna.
- Developer menggunakan REST API dengan API Client purpose `developer_api` dan mengelola API Client melalui `/backoffice`; Admin tidak dapat mengelola akun Developer.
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

`X-Tenant-Token` adalah identitas client komunikasi Frontend/Backend atau integrasi API; token tersebut bukan identitas pengguna dan bukan permission resource. Backend memvalidasi token API Client, pengguna/token Sanctum, purpose client, role, dan permission secara terpisah. BFF menyimpan bearer token Backend dalam memory/session map server-side; browser tidak menerima bearer token Backend dan tidak mengakses database. `DatabaseSeeder` aktual hanya menjalankan role/permission, akun, dan kategori; tidak ada API Client atau tenant-token seed. Maka username/password demo berasal dari source, tetapi keberhasilan login tetap bergantung pada API Client valid yang tersedia di database dan belum diverifikasi.

## Role dan hak akses

| Kemampuan | Developer | Admin | Viewer |
|---|---|---|---|
| Login Frontend | Tidak | Ya | Ya |
| Melihat katalog melalui Frontend | Tidak | Ya | Ya |
| Mengelola katalog melalui Frontend | Tidak | Ya, sesuai permission | Tidak |
| Mengelola akun Admin/Viewer melalui Frontend | Tidak | Ya, `users.manage` | Tidak |
| REST API | Ya, sesuai permission dan client `developer_api` | Melalui BFF | Melalui BFF |
| `/backoffice` | Ya | Tidak | Tidak |
| Mengelola API Client dan katalog di Filament | Ya | Tidak | Tidak |
| Mengelola akun Developer | Developer tidak dikelola lewat Frontend | Tidak | Tidak |

Role aplikasi: `developer`, `admin`, `viewer`. Permission katalog: `equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete`; permission pengelolaan pengguna `users.manage` hanya diberikan kepada `admin`. Developer menggunakan permission API terpisah `api.equipments.manage`. User admin hanya dapat mengelola akun ber-role `admin` atau `viewer`; endpoint dan query Backend menolak akun ber-role `developer`. Pemeriksaan `/backoffice` ditegakkan oleh `User::canAccessPanel()` di Backend.

### Akun development dari `DefaultUserSeeder`

| Role | Username/Email | Password |
|---|---|---|
| Developer | `developer@katalog.test` | `developer` |
| Admin | `admin` | `admin` |
| Viewer | `viewer` | `viewer` |

Akun ini hanya untuk development lokal dan harus diganti sebelum deployment. Nilai tersebut berasal dari seeder; database aktual tidak diperiksa.

## Data dan API

Tabel katalog akhir yang dituju:

- `kategori`: `id`, `nama`, `slug`, `is_active`, timestamps.
- `peralatan`: `id`, `kategori_id`, `kode`, `nama`, `is_active`, timestamps.

`kategori_id` memiliki foreign key ke kategori; `kode` memiliki unique index global.

| Method | Path | Akses |
|---|---|---|
| GET | `/api/kategori` | Admin/Viewer melalui BFF; Developer API langsung |
| GET | `/api/kategori/{id}` | Admin/Viewer/Developer melalui REST langsung; tidak diteruskan BFF |
| POST | `/api/kategori` | Admin/Developer melalui REST langsung; tidak tersedia melalui BFF (pengelolaan UI memakai Filament) |
| PUT/PATCH | `/api/kategori/{id}` | Admin/Developer melalui REST langsung; tidak tersedia melalui BFF (pengelolaan UI memakai Filament) |
| DELETE | `/api/kategori/{id}` | Admin/Developer melalui REST langsung; tidak tersedia melalui BFF (pengelolaan UI memakai Filament) |
| GET | `/api/peralatan?page=1&per_page=25` | Admin/Viewer melalui BFF; Developer API langsung |
| GET | `/api/peralatan/{id}` | Admin/Viewer/Developer melalui REST langsung; tidak diteruskan BFF |
| POST | `/api/peralatan` | Admin melalui BFF; Developer API langsung |
| PUT/PATCH | `/api/peralatan/{id}` | Admin melalui BFF; Developer API langsung |
| DELETE | `/api/peralatan/{id}` | Admin melalui BFF; Developer API langsung |
| GET | `/api/users?page=1&per_page=15&q=...` | Admin saja; melalui BFF dan permission `users.manage` |
| POST | `/api/users` | Admin saja; melalui BFF dan permission `users.manage` |
| PUT/PATCH | `/api/users/{id}` | Admin saja; melalui BFF dan permission `users.manage` |
| DELETE | `/api/users/{id}` | Admin saja; melalui BFF dan permission `users.manage` |

BFF hanya meneruskan endpoint yang diizinkan pada `frontend/core/server/bff.js`. Endpoint pengelolaan pengguna tidak diizinkan untuk Viewer, dan backend juga memvalidasi purpose API Client, Sanctum ability, role, serta permission. Payload akun hanya menerima role `admin`/`viewer`; hasil pencarian menyembunyikan akun Developer. API mengembalikan envelope `success`, `message`, `data`, dan `errors`; validasi menghasilkan 422.

## Filament `/backoffice`

URL panel adalah `/backoffice`. Hanya user aktif dengan tepat satu role `developer` yang lolos `User::canAccessPanel()`; Backend menegakkan pembatasan ini. Resource Filament meliputi User, Kategori, Peralatan, API Client, dan Login Throttles. Resource User tidak menampilkan atau menawarkan role Developer, sehingga akun Developer tidak dapat dikelola melalui form. Login Throttles bersifat informasi saja selain aksi reset/unlock yang mengunci record di transaksi dan mencatat actor, record, hash identitas, serta nilai sebelumnya ke log aplikasi. Tidak ada CRUD langsung untuk tabel throttle. Admin mengelola pengguna dan katalog melalui Frontend/BFF; Developer tidak diberi akses pengelolaan pengguna Frontend.

## Struktur repository

- `backend/`: Laravel REST API, autentikasi, model, controller, middleware, migrations, seeders, dan Filament.
- `frontend/`: React/Vite, halaman katalog, API helper, Node.js BFF, serta theme.
- `docker/`: Dockerfile PHP dan konfigurasi Nginx.
- `docker-compose.yml`: service Nginx, PHP-FPM, MariaDB, dan Frontend.
- `docs/`: dokumentasi aplikasi, desain, kontrak API, audit statis, dan handover.

## Instalasi dan Menjalankan Aplikasi

Seluruh perintah Docker Compose dijalankan dari direktori root repository.

### 1. Clone Repository

```cmd
git clone https://github.com/radex55/ddms.git
cd ddms
```

### 2. Menjalankan Docker

```cmd
docker compose down
docker compose build --no-cache --progress=plain php
docker compose up -d
```

Periksa container:

```cmd
docker compose ps
```

### 3. Menyiapkan Backend Laravel

Salin file environment:

```cmd
copy backend\.env.example backend\.env
```

Sesuaikan konfigurasi database pada `backend/.env`:

```env
BASE_URL=http://localhost:8000

DB_CONNECTION=mysql
DB_HOST=mariadb
DB_PORT=3306
DB_DATABASE=db_ddms
DB_USERNAME=user_ddms
DB_PASSWORD=password_ddms
```

Install dependency:

```cmd
docker compose exec php composer install
```

Generate application key:

```cmd
docker compose exec php php artisan key:generate
```

Jalankan migrasi:

```cmd
docker compose exec php php artisan migrate
```

Jalankan seeder:

```cmd
docker compose exec php php artisan db:seed
```

Atau jika ingin menjalankan migrasi dan seeder sekaligus:

```cmd
docker compose exec php php artisan migrate --seed
```

Seeder harus menyediakan akun uji, perangkat daerah fiktif, permintaan contoh, dan riwayat status sesuai ketentuan tugas.

Backend dan REST API:

```text
http://localhost:8000
```

Backoffice Filament:

```text
http://localhost:8000/backoffice
```

### 4. Menyiapkan Frontend Web

Salin file environment:

```cmd
copy frontend\.env.example frontend\.env
```

Konfigurasi frontend:

```env
BASE_URL=http://localhost:5173
REST_API=http://localhost:8000
TOKEN_TENANT=
# PUBLIC_ORIGINS=http://localhost:5173  # opsional; Compose sudah mengaturnya

```

Keterangan:

- `BASE_URL`: alamat frontend web.
- `REST_API`: alamat REST API Laravel.
- `PUBLIC_ORIGINS`: daftar origin yang diizinkan, dipisahkan koma. Docker Compose memasukkan domain publik serta `localhost` dan `127.0.0.1`; sesuaikan domain publik jika berbeda. BFF membandingkan Origin request dengan daftar tetap ini. `PUBLIC_ORIGIN` tetap didukung untuk satu origin.
- `TOKEN_TENANT`: token tenant yang diperoleh melalui pengelolaan API Client di backend. BFF memerlukannya sebagai konfigurasi server; variabel dari `backend/.env` tidak otomatis tersedia di container frontend.
- Di Docker Compose, frontend mengakses Laravel melalui `REST_API=http://nginx` (network service Docker), bukan `localhost:8000` yang menunjuk ke container frontend sendiri. `TRUST_PROXY=1` diaktifkan untuk menerima host/protokol HTTPS dari Cloudflare Tunnel/reverse proxy.
- Saat menjalankan frontend langsung dari host, atur `REST_API=http://localhost:8000`; set `TRUST_PROXY=1` hanya jika host berada di belakang trusted HTTPS proxy.
- Letakkan token tenant aktif di `frontend/.env` sebagai `TOKEN_TENANT=...` atau environment service frontend. Jangan gunakan prefix `VITE_`, jangan commit atau bagikan nilai token. Setelah mengubah `.env`, restart service frontend.

Alur request: browser memanggil endpoint same-origin `/api/*` pada BFF (`server/dev.js`/`server/prod.js`). Login browser tetap memakai `/api/auth/login`; BFF memetakannya ke endpoint Laravel `/api/login`. BFF meneruskan request yang diizinkan berdasarkan `REST_API` serta menambahkan tenant token dan user bearer token di server.

Debug BFF: jalankan `npm run dev` di terminal dan lihat baris `[BFF]`. Untuk Docker gunakan `docker compose logs -f frontend`. Pada `origin_rejected`, log memuat Origin yang diterima, origin yang diharapkan, serta header host/protokol proxy untuk membandingkan konfigurasi; log tidak mencatat password atau token.

Install dependency:

```cmd
docker compose exec frontend npm install
```

Restart docker setelah ubah .env:

```cmd
docker compose down
docker compose up -d
```

Frontend dapat diakses melalui:

```text
http://localhost:5173
```

Catatan: nama variabel environment harus sesuai dengan mekanisme pembacaan konfigurasi pada source code frontend. Jika menggunakan Vite secara langsung dari browser, perhatikan ketentuan prefix `VITE_`. Jika setelah login muncul blank putih, hard refresh (ctrl + F5)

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