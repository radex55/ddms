# Aplikasi Katalog Peralatan Kantor

Modul Katalog Peralatan Kantor ditambahkan ke aplikasi Laravel + React existing. Repository asal juga memuat SPPPAPD untuk manajemen permintaan; modul tersebut tetap tersedia dan workflow permintaannya tidak diganti oleh CRUD katalog.

## Fitur katalog

- Daftar peralatan dari REST API dengan pagination, kategori, status aktif/nonaktif, dan nomor baris.
- Admin dapat menambah, mengubah, dan menghapus peralatan secara langsung tanpa approval.
- Viewer dapat membaca katalog saja.
- Kategori aktif diambil dari REST API dan disediakan melalui seeder.
- Kode unik pada scope perangkat daerah; kode record sendiri dapat dipertahankan saat edit.
- Akses data katalog dibatasi tenant berdasarkan `perangkat_daerah_id`.

## Teknologi

- Backend: PHP 8.5, Laravel 13, Sanctum, Spatie Laravel Permission, Filament/Livewire.
- Frontend: React 19, Vite, Node.js BFF.
- Database: MariaDB 12.3 pada Docker Compose. `backend/.env.example` menggunakan SQLite sebagai default local Laravel.
- Infrastruktur: Nginx, PHP-FPM, MariaDB, Node frontend dalam Docker Compose.

Versi dependency tepat berada pada `backend/composer.lock`, `frontend/package.json`, dan lockfile frontend.

## Struktur repository

- `backend/`: Laravel API, model, migration, seeder, auth, permission, dan policy/service existing.
- `frontend/`: React/Vite, halaman aplikasi, API helper, Node BFF, dan CSS.
- `docker/`: Dockerfile PHP dan konfigurasi Nginx.
- `docker-compose.yml`: service Nginx, PHP-FPM, MariaDB, dan frontend.
- `docs/`: analisis, desain, kontrak API, audit, progres, dan handover.
- `instruksi-aplikasi/`: dokumen sumber tugas; dokumen yang bertanda rahasia tidak boleh disebarluaskan atau disalin ke artefak publik.

## Arsitektur

```text
Browser React
  -> same-origin Node BFF (session, CSRF, role/path allowlist)
  -> Nginx
  -> Laravel REST API (tenant token, Sanctum, Spatie Permission)
  -> Eloquent
  -> MariaDB
```

Browser tidak membuka koneksi database. BFF menyimpan bearer token Laravel di server; `TOKEN_TENANT` juga merupakan konfigurasi server-only. BFF menangani session/CSRF/origin, dan backend tetap sumber otorisasi serta tenant scope.

## Authentication, role, dan multitenancy

- Login API existing dilindungi `tenant` dan `throttle:10,1` serta pengendalian percobaan login.
- Semua route katalog membutuhkan `X-Tenant-Token`, `auth:sanctum`, `reject.god`, serta permission yang sesuai.
- Permission Spatie (guard `web`): `equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete`.
- Admin memiliki permission CRUD katalog; Viewer hanya `equipments.view`. BFF dan controller juga membatasi role Viewer agar read-only.
- Tenant data adalah `perangkat_daerah_id` user. User tenant-bound tidak memilih tenant di request; backend menerapkan scope dari akun.
- Admin global (akun admin existing tanpa perangkat daerah) dapat membaca semua tenant dan memilih perangkat daerah saat create. Update tidak memindahkan record antartenant.
- Kategori adalah referensi global. Approval flow permintaan tetap terpisah dari CRUD katalog.

## Ringkasan REST API katalog

Semua endpoint diakses oleh browser melalui BFF same-origin; backend tetap menerima request Sanctum + token tenant.

| Method | Endpoint | Permission |
|---|---|---|
| GET | `/api/kategori` | `equipments.view` |
| GET | `/api/peralatan?page=1&per_page=25` | `equipments.view` |
| POST | `/api/peralatan` | `equipments.create` |
| PUT/PATCH | `/api/peralatan/{id}` | `equipments.update` |
| DELETE | `/api/peralatan/{id}` | `equipments.delete` |

Response memakai envelope `success`, `message`, `data`; daftar memiliki pagination di `data.meta`. Validation errors tersedia di `errors`. Status yang ditangani meliputi 401, 403, 404, 422, dan error server generik.

## Persiapan environment

Jangan commit file `.env`, tenant token, application key, atau credential. Nilai development default pada Compose hanya untuk penggunaan lokal dan tidak boleh dipakai sebagai konfigurasi produksi.

### Backend

`backend/.env.example` adalah template Laravel lokal dan default-nya memakai SQLite. Untuk Docker Compose, siapkan `backend/.env` dengan `APP_URL` dan konfigurasi database yang cocok dengan service `mariadb` di `docker-compose.yml`:

- `DB_CONNECTION=mysql`
- `DB_HOST=mariadb`
- `DB_PORT=3306`
- `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` harus diselaraskan dengan environment service MariaDB Compose.

Set `APP_KEY` menggunakan mekanisme Laravel sebelum menjalankan aplikasi. Jangan menampilkan nilai password pada dokumentasi atau menyimpan credential Compose pada environment produksi.

### Frontend / BFF

Salin `frontend/.env.example` ke `frontend/.env` jika perlu. Variabel server-only yang tersedia:

- `REST_API`: Docker Compose mengatur `http://nginx`; saat BFF dijalankan dari host, gunakan `http://localhost:8000`.
- `TOKEN_TENANT`: tenant API Client token yang valid; jangan gunakan prefix `VITE_`.
- `PUBLIC_ORIGIN` atau `PUBLIC_ORIGINS`: origin publik yang diizinkan.
- `TRUST_PROXY`: aktifkan hanya untuk trusted proxy; Compose menetapkan `1`.
- `PORT` dan `HOST`: listener Node (template frontend menetapkan port `5173` dan host `0.0.0.0`).

Tenant token harus tersedia pada environment proses BFF dan tidak dikirim ke bundle/browser storage.

## Menjalankan Docker Compose

Prasyarat: Docker Engine/Desktop dan Docker Compose aktif. Perintah dijalankan dari root repository.

```sh
docker compose up -d --build
docker compose exec php composer install
docker compose exec php php artisan key:generate
docker compose exec php php artisan migrate --seed
```

Sebelum menjalankan migration/seeder pada database berisi data, tinjau efeknya terlebih dahulu dan buat backup sesuai kebijakan. Hindari reset database. Seeder dapat dijalankan setelah migration dengan `php artisan db:seed` jika memang diperlukan.

URL yang didefinisikan pada Compose:

- Frontend/BFF: `http://localhost:5173` (Compose juga memetakan `3000` ke port yang sama).
- Laravel melalui Nginx: `http://localhost:8000`.
- MariaDB host port: `3307`; antarservice Compose memakai host `mariadb` port `3306`.

Service frontend Compose menjalankan `npm install` lalu `npm run dev -- --host 0.0.0.0`. Tanpa Docker, `npm run dev` dari direktori `frontend/` memakai konfigurasi `.env` dan harus dapat menjangkau backend pada `REST_API`.

## Dokumentasi teknis

- `docs/README.md`: indeks dokumen.
- `docs/01-project-analysis.md`–`docs/04-database-design.md`: analisis, arsitektur, dan database.
- `docs/05-backend-implementation-plan.md` dan `docs/06-frontend-implementation-plan.md`: implementasi tiap layer.
- `docs/07-api-contract.md` dan `docs/08-authorization-and-multitenancy.md`: kontrak API serta akses/tenant.
- `docs/11-backend-static-audit.md` dan `docs/12-full-stack-static-audit.md`: audit statis backend dan full stack.
- `docs/13-project-handover.md`: status dan catatan handover.
- `backend/README.md` dan `frontend/README.md`: panduan per layer.

## Batasan dan status verifikasi

Implementasi dinilai dari pembacaan source, bukan runtime. PHPUnit, Pest, test otomatis/manual, browser check, build, migration, seeder, dan akses database tidak dilakukan pada finalisasi dokumentasi. Pemeriksaan ESLint sebelumnya melaporkan masalah pada `react-hooks/set-state-in-effect` di halaman peralatan dan arahan disable yang tidak terpakai; finalisasi ini tidak menjalankan lint ulang dan tidak mengubah source. Perilaku API, konfigurasi environment lokal, migrasi, seeder, tampilan desktop/mobile, dan integrasi live masih perlu diverifikasi di environment yang sesuai.
