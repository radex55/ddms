# Aplikasi Katalog Peralatan Kantor

Aplikasi katalog peralatan kantor berbasis Laravel REST API, React, dan Node.js BFF. Repository ini difokuskan pada katalog: kategori dan data peralatan tanpa workflow approval atau tenant organisasi.

## Fitur

- Login frontend untuk role `admin` dan `viewer`.
- Admin dapat melihat, menambah, mengubah, dan menghapus peralatan.
- Viewer hanya dapat melihat daftar peralatan.
- Developer tidak dapat menggunakan Frontend; developer menggunakan REST API dengan client purpose `developer_api`.
- Kode peralatan unik secara global, kategori wajib, dan status aktif/nonaktif.
- Daftar, form, validasi, loading, empty, error, success, dan konfirmasi hapus.

## Teknologi

- Backend: PHP 8.5, Laravel 13, Sanctum, Spatie Laravel Permission, Filament 5.
- Frontend: React 19, Vite, Node.js BFF.
- Database/infra: MariaDB, Nginx, PHP-FPM, dan Node melalui Docker Compose.
- Konfigurasi dependency berada di `backend/composer.json` dan `frontend/package.json` beserta lockfile.

## Struktur repository

- `backend/`: REST API, autentikasi, middleware client, model katalog, migration, seeder, dan panel Filament terbatas.
- `frontend/`: React/Vite, halaman katalog, API helper, dan Node BFF.
- `docker/`: Dockerfile PHP dan konfigurasi Nginx.
- `docker-compose.yml`: orkestrasi Nginx, PHP-FPM, MariaDB, dan Frontend.
- `docs/`: analisis, desain, kontrak API, audit statis, cleanup, dan handover.

## Arsitektur

```text
Browser React
  -> Node BFF same-origin (HttpOnly session, CSRF, origin/path/role checks)
  -> Laravel REST API (X-Tenant-Token + Sanctum + Spatie)
  -> Eloquent
  -> MariaDB
```

`X-Tenant-Token` mempertahankan identitas API client komunikasi FEBE; token itu bukan identitas pengguna dan bukan hak akses resource. API client memiliki purpose `frontend_bff` atau `developer_api`. BFF menyimpan bearer token Backend di server memory/session map dan meneruskannya sendiri. Browser tidak menerima bearer token Backend atau koneksi database langsung.

## Role, izin, dan akses

Terdapat tiga role bisnis: `developer`, `admin`, dan `viewer`.

| Jalur | Developer | Admin | Viewer |
|---|---|---|---|
| Frontend/BFF | Ditolak | Katalog + CRUD | Katalog read-only |
| REST API | `developer_api`, permission `api.equipments.manage` | `frontend_bff`, permission katalog | `frontend_bff`, `equipments.view` |
| Filament `/backoffice` | Diizinkan untuk pengelolaan API client | Ditolak | Ditolak |

Backend memvalidasi autentikasi, purpose API client, role, token ability Sanctum, dan permission. Tanpa autentikasi, API menolak dengan 401; autentikasi yang tidak berhak ditolak dengan 403. Developer tidak menggunakan permission CRUD Admin.

Permission katalog: `equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete`. Permission developer khusus API: `api.equipments.manage`.

## REST API

Semua request memerlukan `X-Tenant-Token`; endpoint katalog juga memerlukan Sanctum bearer token dan konteks role/client yang sesuai.

| Method | Endpoint | Akses |
|---|---|---|
| GET | `/api/kategori` | Admin, Viewer via BFF; Developer via developer API |
| GET | `/api/peralatan?page=1&per_page=25` | Admin, Viewer via BFF; Developer via developer API |
| POST | `/api/peralatan` | Admin via BFF; Developer via developer API |
| PUT/PATCH | `/api/peralatan/{id}` | Admin via BFF; Developer via developer API |
| DELETE | `/api/peralatan/{id}` | Admin via BFF; Developer via developer API |

API memakai envelope `success`, `message`, `data`, dan `errors`. Duplikasi kode menghasilkan 422 pada field `kode`. Detail peralatan terpisah tidak diperlukan oleh UI saat ini.

## Environment dan komunikasi BFF

Jangan commit `.env`, application key, password, atau token. `backend/.env.example` memakai konfigurasi lokal; sesuaikan database untuk Docker Compose.

Variabel BFF server-only yang digunakan:

- `REST_API`: URL Laravel yang dapat dijangkau proses BFF (`http://nginx` dalam Compose; `http://localhost:8000` bila dari host).
- `TOKEN_TENANT` (fallback kompatibilitas `TENANT_TOKEN`): token API client yang dikirim sebagai `X-Tenant-Token`. Frontend runtime harus memakai client purpose `frontend_bff`.
- `PUBLIC_ORIGIN`/`PUBLIC_ORIGINS`, `TRUST_PROXY`, `PORT`, dan `HOST` sesuai topologi deployment.

Developer API menggunakan API client terpisah dengan purpose `developer_api`; jangan memakai token itu sebagai konfigurasi BFF.

## Docker Compose

Jalankan dari root repository setelah memeriksa konfigurasi dan dampak migration terhadap database existing:

```sh
docker compose up -d --build
docker compose exec php composer install
```

Migration/seeder tidak dijalankan otomatis oleh panduan refactor ini. Tinjau `docs/14-legacy-cleanup-and-migration-plan.md`, siapkan backup dan langkah pemetaan data sebelum menjalankan perubahan schema. Frontend production memerlukan build baru karena bundle hasil build lama yang memuat modul legacy telah dibuang; build tidak dilakukan pada tugas ini.

Compose memetakan Frontend/BFF ke `http://localhost:5173`, Laravel melalui Nginx ke `http://localhost:8000`, dan MariaDB host port `3307`.

## Dokumentasi

- `docs/01-project-analysis.md`–`docs/04-database-design.md`: analisis dan target arsitektur/data.
- `docs/05-backend-implementation-plan.md`, `docs/06-frontend-implementation-plan.md`: implementasi lintas stack.
- `docs/07-api-contract.md`, `docs/08-authorization-and-multitenancy.md`: API, role, client, dan keamanan.
- `docs/09-implementation-progress.md`, `docs/10-change-log.md`: status perubahan.
- `docs/11-backend-static-audit.md`, `docs/12-full-stack-static-audit.md`: temuan statis.
- `docs/13-project-handover.md`, `docs/14-legacy-cleanup-and-migration-plan.md`: handover dan rencana migrasi.
- `backend/README.md`, `frontend/README.md`: catatan tiap komponen.

## Status verifikasi

Status ini berasal dari pembacaan source dan diff saja. PHPUnit/Pest, test otomatis/manual, browser, lint, build, HTTP/API request, database, migration, dan seeder tidak dijalankan. Perilaku runtime, pengaruh migration pada data existing, provisioning akun, konfigurasi deployment, dan tampilan responsive belum diverifikasi. Repository belum dapat dinyatakan production-ready berdasarkan audit statis ini.

