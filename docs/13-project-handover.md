# 13 — Project Handover

## Ringkasan

Modul Katalog Peralatan Kantor ditambahkan pada aplikasi Laravel + React existing. Modul SPPPAPD dan workflow permintaan yang sudah ada tetap dipertahankan. Dokumen ini mencatat keadaan source saat handover; dokumen bukan bukti hasil runtime.

## Fitur yang tersedia pada source

- Daftar peralatan melalui REST API, dengan pagination dan nomor baris.
- Data peralatan: kode, nama, kategori aktif, dan status aktif/nonaktif.
- Admin dapat create/update/delete langsung tanpa approval; Viewer hanya membaca.
- Form menggunakan endpoint kategori untuk dropdown; Admin global memilih perangkat daerah saat create.
- Tenant-bound user tidak mengirim tenant ID bebas; backend memakai `perangkat_daerah_id` user. Update tidak memindahkan record lintas tenant.
- Konfirmasi delete, validasi field dari response backend, loading/empty/error/retry/success state.
- Unique code pada database per tenant dan validasi API; duplicate index race yang terdeteksi dipetakan ke error field kode 422.

## Arsitektur akhir

```text
React browser
  -> same-origin Node BFF (session cookie, CSRF, origin + route + role gate)
  -> Nginx
  -> Laravel API (tenant token + Sanctum bearer + Spatie permission + role check)
  -> Eloquent
  -> MariaDB
```

Browser tidak mengakses database. BFF menyimpan Sanctum bearer token di server session, mengirim `X-Tenant-Token` ke Laravel, dan memeriksa origin/CSRF untuk request mutasi. `perangkat_daerah_id` dari identitas user adalah scope tenant data. API client token tidak menggantikan scope organisasi.

## Matriks hak akses

| Aksi | Admin | Viewer |
|---|---|---|
| Melihat daftar peralatan | Ya | Ya |
| Melihat kategori aktif | Ya | Ya |
| Tambah peralatan | Ya | Tidak |
| Ubah peralatan | Ya | Tidak |
| Hapus peralatan | Ya | Tidak |

Permission Spatie menggunakan guard `web`: `equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete`. BFF dan UI role gate adalah lapisan tambahan; backend tetap sumber otorisasi utama.

Admin global existing (tanpa perangkat daerah) dapat membaca seluruh tenant dan harus menentukan perangkat daerah saat create. Admin/user tenant-bound dibatasi ke organisasinya. Kategori bersifat global. Role `god` tetap ditolak pada REST API oleh middleware existing.

## Ringkasan endpoint API

Semua endpoint katalog membutuhkan middleware tenant, Sanctum auth, reject.god, dan permission/role yang sesuai.

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/kategori` | Kategori aktif (`data.items`: id, nama) |
| GET | `/api/peralatan?page=1&per_page=25` | Daftar dan `data.meta` pagination |
| POST | `/api/peralatan` | Create peralatan; Admin global mengirim tenant |
| PUT/PATCH | `/api/peralatan/{id}` | Partial update tanpa tenant move |
| DELETE | `/api/peralatan/{id}` | Delete langsung |

Response menggunakan envelope `success`, `message`, `data`, `meta`; validation response membawa `errors`. Status desain/source: 401 autentikasi, 403 akses, 404 data/tenant tidak ditemukan, 422 validasi termasuk duplicate code, 500 kesalahan server generik. Status runtime belum diuji.

## File dan komponen utama

Backend:
- `backend/routes/api.php` — route auth dan katalog.
- `backend/bootstrap/app.php` — middleware alias dan exception JSON API.
- `backend/app/Http/Controllers/Api/PeralatanController.php`, `KategoriController.php` — CRUD, role/tenant checks, validation, response mapping.
- `backend/app/Models/Peralatan.php`, `Kategori.php`, `PerangkatDaerah.php` — relasi domain.
- `backend/database/migrations/2026_12_16_000001_create_kategori_table.php` dan `2026_12_16_000002_create_peralatan_table.php` — schema kategori/peralatan.
- `backend/database/seeders/KategoriSeeder.php`, `RolePermissionSeeder.php`, `DatabaseSeeder.php` — kategori, role, permission.
- `backend/app/Http/Middleware/ValidateTenantToken.php` — validasi API client token existing.

Frontend/BFF:
- `frontend/core/modules/commons/app/App.jsx` — shell, session, navigation dan role-aware routing.
- `frontend/core/helpers/routes.js` — route `/peralatan`.
- `frontend/core/modules/peralatan/pages/default/index.jsx` dan `style.css` — list/forms/states/responsive source.
- `frontend/core/api/api.js` — same-origin HTTP, CSRF, `APIError`, session expiry handling.
- `frontend/core/server/bff.js` — login/session, proxy, tenant/bearer headers, origin/CSRF, allowlist dan role gate katalog.

## Dokumentasi yang tersedia

- `README.md` — panduan utama proyek.
- `backend/README.md`, `frontend/README.md` — panduan per layer.
- `docs/01-project-analysis.md` sampai `docs/08-authorization-and-multitenancy.md` — analisis, desain, kontrak dan permission/tenant.
- `docs/09-implementation-progress.md`, `docs/10-change-log.md` — progres dan perubahan.
- `docs/11-backend-static-audit.md`, `docs/12-full-stack-static-audit.md` — audit statis.
- Dokumen ini (`docs/13-project-handover.md`) — handover.

## Konfigurasi sebelum menjalankan

1. Pastikan Docker Engine/Desktop dan Compose aktif.
2. Buat `backend/.env` dari `backend/.env.example`. Template default memakai SQLite; untuk Compose atur MySQL/MariaDB host `mariadb`, port internal `3306`, database `db_ddms`, serta username/password agar sama dengan environment service MariaDB pada `docker-compose.yml`. Nilai Compose development bukan credential produksi.
3. Siapkan `APP_KEY` melalui Laravel setelah container dan dependency tersedia.
4. Buat `frontend/.env` dari `frontend/.env.example` bila diperlukan. `REST_API` pada host-run adalah `http://localhost:8000`; Compose menyediakan `http://nginx`. Isi `TOKEN_TENANT` dengan API Client token valid. Jangan gunakan prefix `VITE_` untuk rahasia atau commit `.env`.
5. Jika di belakang reverse proxy, atur origin publik dan trust proxy hanya untuk proxy tepercaya. HTTPS produksi harus disiapkan agar cookie dapat menggunakan flag Secure.
6. Tinjau migration dan efek seeder sebelum menjalankan pada database yang berisi data. Jangan reset database tanpa backup/otorisasi.
7. Perintah dasar berdasarkan Compose: `docker compose up -d --build`; pasang dependency backend dengan `docker compose exec php composer install`; siapkan key/migrasi mengikuti README Backend. Frontend container menjalankan install dan dev server sesuai `docker-compose.yml`.

## Status implementasi dan verifikasi

Sudah diimplementasikan berdasarkan source:
- Backend migrations/models/seeders/routes/controllers, tenant scoping, permission dan CRUD.
- Frontend halaman katalog, request API same-origin, role UI, forms, pagination, state/error handling, dan responsive rules.
- BFF role gate katalog dan session-expiry handling pada API helper.
- Duplicate unique-index race yang terdeteksi diterjemahkan ke error 422.

Sudah diperiksa secara statis:
- Route/permission/controller/API response shape.
- Auth/BFF cookie, CSRF, bearer dan tenant-token flow.
- Frontend request methods/payload mapping serta responsive CSS source.
- `docker-compose.yml`, Dockerfile PHP dan Nginx configuration untuk dokumentasi konfigurasi.

Belum diverifikasi saat runtime:
- Migration/seeder/database dan data existing.
- HTTP 401/403/404/422/500, Sanctum/BFF session, tenant isolation, permission cache, serta semua CRUD.
- Tampilan di browser desktop/tablet/mobile.
- Aplikasi berjalan di Docker atau environment lokal.
- ESLint terakhir yang tercatat sebelumnya menemukan satu error `react-hooks/set-state-in-effect` dan satu unused-disable warning pada halaman peralatan. Perintah berikutnya melarang lint, jadi status lint tetap WARNING; source tidak diubah pada finalisasi dokumentasi ini.

## Risiko dan pekerjaan tertunda

- Admin global memiliki akses baca lintas tenant sesuai source/design; konfirmasi kebijakan bisnis ini sebelum production deployment.
- Session BFF disimpan dalam memory process; restart atau beberapa replica tanpa shared session store dapat mengakhiri/tidak berbagi sesi.
- Flag Secure cookie bergantung HTTPS dan konfigurasi trusted proxy.
- Credential default Docker hanya untuk development dan perlu diganti sebelum lingkungan yang terekspos.
- Audit source tidak membuktikan integritas data pada DB existing; lakukan review/backup terpisah sebelum migration/seeder.
- Setelah instruksi berikutnya mengizinkan, tim developer perlu menyelesaikan lint warning/error, meninjau migration, menyiapkan `.env`/token tenant, lalu melakukan verifikasi runtime sesuai kebijakan proyek.

## Catatan untuk developer berikutnya

- Jangan mengubah `X-Tenant-Token` menjadi tenant data scope; scope organisasi katalog berasal dari user `perangkat_daerah_id`.
- Jangan menambahkan API baru atau mengubah approval workflow permintaan untuk CRUD katalog.
- Pertahankan server-side BFF secrets, CSRF/origin checks, allowlist route, dan role gate.
- Jangan menganggap `PASS (statis)` sebagai hasil uji fungsional; dokumentasikan setiap verifikasi runtime secara terpisah saat diizinkan.
