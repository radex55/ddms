# 01 — Analisis Project Existing

## Ringkasan

Project sudah berisi aplikasi SPPPAPD untuk pengelolaan permintaan pengembangan aplikasi, bukan aplikasi katalog peralatan. Implementasi yang diminta harus berupa modul tambahan pada source existing, bukan membuat ulang project.

## Teknologi dan infrastruktur yang ditemukan

- Backend: PHP `^8.5`, Laravel `^13.17` (lockfile mencatat Laravel 13.46.0), Laravel Sanctum 4, Spatie Laravel Permission 8, Filament 5, MariaDB pada Compose.
- Frontend: React 19 + Vite, router pathname internal, helper HTTP berbasis `fetch` same-origin.
- BFF: Node.js di `frontend/core/server/`; menyimpan bearer token Laravel di sesi server dan mem-proxy `/api/*`.
- Infrastruktur: Docker Compose berisi Nginx, PHP-FPM, MariaDB, dan frontend Node. Host ports didefinisikan pada `docker-compose.yml`.

## Modul yang tersedia

- Backend: autentikasi, user, perangkat daerah, permintaan, riwayat status, lampiran, policy/service, Filament, Sanctum, Spatie Permission, middleware token tenant, serta throttling login.
- Frontend: dashboard, permintaan, pengguna, perangkat daerah, profil; layout, dialog/form umum, tabel dan pagination, searchable select, toast, mobile styling.
- Tidak ditemukan model, tabel, seeder, endpoint, atau halaman peralatan/kategori pada source aplikasi yang diperiksa.

## Temuan penting

- `/api/*` terlindungi `tenant`, `auth:sanctum`, dan middleware aplikasi `reject.god`; API auth failure menghasilkan JSON 401.
- Role existing: `god`, `admin`, `developer`, `operator`. Belum ada `viewer` atau permission katalog.
- `X-Tenant-Token` memilih API client dan dipakai untuk validasi pemanggil, tetapi model `ApiClient` tidak berelasi dengan perangkat daerah. Itu sendiri bukan tenant isolation data.
- User dapat memiliki `perangkat_daerah_id`; permintaan operator memakai kolom itu untuk scope organisasi. Admin seed saat ini tidak memiliki perangkat daerah.
- Approval/verifikasi adalah alur permintaan dan tidak boleh dihapus untuk menambah CRUD langsung katalog.
- Frontend BFF menerapkan allowlist route. Endpoint katalog harus ditambahkan ke allowlist selain route Laravel.
- `backend/README.md` masih boilerplate Laravel. README root dan frontend menjelaskan SPPPAPD.
- `backend/.env.example` memakai SQLite; Compose menjalankan MariaDB dengan konfigurasi database-nya sendiri. Nilai database README root saat ini tidak sama dengan Compose.
- Direktori docs awal hanya memuat instruksi master. Folder instruksi PDF di-ignore Git; PDF mengandung penanda rahasia dan tidak boleh disalin atau dipublikasikan.

## Konflik dan batasan

- Instruksi master melarang seluruh pengujian, sedangkan PDF meminta tes otomatis dan manual. Implementasi mengikuti larangan yang lebih spesifik pada instruksi master; tidak ada test, build, browser check, atau migration yang dijalankan.
- Host tidak menyediakan PHP/Composer. Docker CLI terpasang tetapi Docker daemon tidak berjalan. Backend tidak dapat dieksekusi atau di-lint dalam sesi ini.
- Workspace yang diperiksa tidak dikenali sebagai repository Git, sehingga `git status` tidak tersedia untuk baseline diff.

## Risiko desain

Tenant data harus memiliki kunci yang eksplisit. Desain target memakai `perangkat_daerah_id` sebagai tenant untuk data peralatan; user berorganisasi hanya melihat organisasinya. Admin global existing (tanpa `perangkat_daerah_id`) dapat memilih tenant ketika membuat data; update mempertahankan tenant record dan tidak memindahkan data lintas tenant. Peran `god` tetap ditolak dari REST API sesuai kebijakan existing.
