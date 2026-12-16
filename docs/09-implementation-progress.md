# 09 — Progress Implementasi

## Status source

| Area | Status source | Catatan |
|---|---|---|
| Model dan controller katalog | IMPLEMENTED | Kategori, peralatan, list dan CRUD langsung; validasi backend dan duplicate code handling tersedia. |
| Database migration | IMPLEMENTED IN SOURCE | Migration create kategori/peralatan dan migration lanjutan untuk skema global/purpose tersedia. Belum diterapkan ke DB. |
| Role/permission | IMPLEMENTED IN SOURCE | Seeder mendefinisikan role aplikasi `developer`, `admin`, `viewer` dan permission katalog/API. Assignment database belum diperiksa. |
| Autentikasi | IMPLEMENTED IN SOURCE | Sanctum, client purpose, device identity, throttling dan user role matching terdapat pada source. |
| API Client | IMPLEMENTED IN SOURCE | Token hash, purpose, expiry, status dan Filament management tersedia. |
| BFF | IMPLEMENTED IN SOURCE | Session in-memory, HttpOnly cookie, CSRF/origin, allowlist, API proxy dan role gate tersedia. |
| Frontend | IMPLEMENTED IN SOURCE | Login Admin/Viewer, katalog, pagination, CRUD Admin, Viewer read-only, error/loading/empty state. |
| Filament | IMPLEMENTED IN SOURCE | `/backoffice` dibatasi ke user aktif Developer; API Client resource. |
| Dokumentasi | UPDATED | README dan dokumen 01–14 serta panduan kerja ditulis ulang. |

## Status implementasi source

Source membentuk alur Admin/Viewer → Frontend → BFF → Laravel API → database. Developer menggunakan API Client `developer_api` dan permission API, serta `/backoffice` untuk API Client. Data katalog tidak memiliki scope organisasi; `kode` global unique pada migration final. Tidak ada approval workflow atau halaman detail terpisah.

## Temuan source yang dicatat, belum diperbaiki

- `.env.example` Frontend masih menyertakan `DOWNLOAD_DIR` dan komentar file unduhan, tetapi `bff.js` tidak lagi membacanya.
- Inventory statis tidak menemukan `frontend/public/index.html`, sedangkan `core/server/prod.js` berhenti jika file tersebut tidak tersedia. Build produksi belum dihasilkan.
- Manifest Composer masih menyertakan Filament Shield dan Media Library; pencarian statis pada `backend/app` tidak menemukan pemakaian aktif. Keputusan penghapusan dependency/lockfile belum dilakukan.
- Migration unique global dapat gagal jika kode di data existing duplikat. Database tidak diakses.
- Seeder membuat role yang ditetapkan source, tetapi isi database aktual dan kemungkinan role manual tambahan tidak diketahui.

Temuan ini dicatat untuk instruksi berikutnya; tidak ada perbaikan source pada pekerjaan dokumentasi.

## Batas verifikasi runtime

`NOT VERIFIED`: HTTP/API, login, CSRF, session, authorization database, migrasi, seeder, relasi DB, Docker runtime, browser/responsive, production build. Tidak ada test, lint, build, HTTP request, migration, seeder atau akses database yang dilakukan.