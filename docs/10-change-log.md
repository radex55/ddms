# 10 — Change Log

## Perencanaan

- Menambahkan dokumentasi analisis project existing dan perbedaan domain SPPPAPD dengan spesifikasi katalog.
- Menentukan `perangkat_daerah_id` sebagai tenant data katalog, dengan Admin global memilih perangkat daerah.
- Menentukan katalog menggunakan Spatie Permission; approval workflow permintaan tetap terpisah.
- Menetapkan endpoint katalog melewati Laravel REST API dan BFF allowlist existing.

## Implementasi Backend

- Menambahkan migrasi `kategori` dan `peralatan` dengan tenant scoping (`perangkat_daerah_id`) dan unique constraint komposit `(perangkat_daerah_id, kode)`.
- Menambahkan model `Kategori` dan `Peralatan` dengan relasi Eloquent (`belongsTo` ke `PerangkatDaerah` dan `Kategori`).
- Menambahkan `KategoriSeeder` idempotent dan memperbarui `DatabaseSeeder`.
- Menambahkan permission katalog (`equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete`) serta role `viewer` pada `RolePermissionSeeder`; assignment role existing bersifat additive, revoke terbatas pada permission katalog untuk Developer/Operator, Viewer hanya diberi view.
- Memperbarui `UserController` agar mendukung role `viewer` dan validasi perangkat daerah.
- Menambahkan `KategoriController` dan `PeralatanController` untuk CRUD langsung peralatan dan pembatasan tenant; controller juga memeriksa role Admin/Viewer agar direct permission tidak membuat Viewer dapat menulis.
- Mendaftarkan route API katalog dengan middleware `tenant`, `auth:sanctum`, `reject.god`, dan alias `permission` Spatie.
- Static audit menemukan alias middleware Spatie belum terdaftar; menambahkan alias `permission` di `bootstrap/app.php`.
- Menyelaraskan permission pada routes dengan nama `equipments.*` sesuai kontrak.
- Memperbarui `backend/README.md` dan dokumentasi target/API/tenancy/progress.
- Menambahkan laporan `docs/11-backend-static-audit.md`.

## Implementasi Frontend

- Menyempurnakan `frontend/core/modules/peralatan/pages/default/index.jsx` yang sudah ada: nomor baris pagination, status/empty/loading/error, retry data kategori/perangkat daerah, edit/create/delete, role gate UI, dan guard double-submit.
- Menyesuaikan `frontend/core/modules/peralatan/pages/default/style.css` untuk pesan validasi/support data dan layout mobile.
- Mengganti `frontend/README.md` dengan dokumentasi source, environment BFF, authentication/session/CSRF, API katalog, permission, dan perintah menjalankan.
- Memperbarui `docs/06-frontend-implementation-plan.md` dan progress/changelog setelah mencocokkan routes/controller/response Backend aktual.
- Tidak mengubah App shell, router, API helper, BFF allowlist, Backend, atau Docker karena source existing sudah sesuai integrasi.

## Finalisasi Dokumentasi — Command 06

- Mengganti README root lama yang menjelaskan SPPPAPD generik, menyebut struktur/fitur yang tidak ada, dan memuat akun uji dengan panduan proyek katalog yang sesuai source/Compose tanpa password.
- Memeriksa konsistensi README Backend/Frontend; mengoreksi klaim lint lulus menjadi catatan bahwa lint sebelumnya melaporkan satu error dan satu warning, tanpa menjalankan ulang.
- Memperbarui `docs/README.md` untuk mengindeks dokumen 01–13.
- Membuat `docs/12-full-stack-static-audit.md` dan `docs/13-project-handover.md` setelah menemukan dokumen 12 yang sebelumnya dinyatakan tersedia belum ada.
- Memperbaiki `docs/01-project-analysis.md` yang sebelumnya menyebut Admin global dapat memilih tenant saat update; source melarang tenant move saat update.
- Memperbarui progres dan risiko verifikasi.
- Tidak mengubah source code atau konfigurasi aplikasi; tidak melakukan test, lint, build, migration, seeder, HTTP request, atau akses database pada Command 06.

