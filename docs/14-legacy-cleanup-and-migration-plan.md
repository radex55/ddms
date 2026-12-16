# 14 — Kondisi Database dan Rencana Migrasi

## Skema akhir yang dituju source

- `kategori`: `id`, `nama`, `slug`, `is_active`, timestamps; slug unique.
- `peralatan`: `id`, `kategori_id`, `kode`, `nama`, `is_active`, timestamps; FK kategori restrict delete; kode unique global.
- `api_clients`: identity key, token hash, status, purpose, expiry, last-used, creator, timestamps.
- Role/permission: Spatie guard `web`; aplikasi menetapkan `developer`, `admin`, `viewer`.

Model akhir `Peralatan` hanya berelasi dengan Kategori. Kolom organisasi tidak termasuk domain katalog atau response API. Controller menolak atribut organisasi tak dikenal pada request mutasi.

## Migration source yang tersedia

1. `2026_12_16_000001_create_kategori_table.php`: membuat kategori.
2. `2026_12_16_000002_create_peralatan_table.php`: schema historis awal peralatan.
3. `2026_12_17_000001_remove_organization_tenant_and_scope_api_clients.php`: menghapus foreign key/index organisasi dari user dan peralatan, membuat unique global `peralatan.kode`, dan menambah `api_clients.purpose` dengan default `frontend_bff`.

Migration awal dipertahankan sebagai histori; final schema tercapai hanya setelah seluruh urutan migration berhasil. Cleanup migration tidak menghapus tabel/tableset database lainnya. Rollback mengembalikan kolom scope lama secara nullable dan composite index; perilaku rollback belum diuji.

## Preflight wajib sebelum deployment

1. Buat backup database yang dapat dipulihkan dan rencana rollback yang disetujui Owner.
2. Periksa duplicate `peralatan.kode` secara global. Migration unique akan gagal bila kode bentrok; source tidak menyediakan merge/pemetaan otomatis.
3. Tinjau dampak pelepasan foreign key dan penghapusan kolom terhadap data lama. Tidak ada database access dalam task dokumentasi ini.
4. Pastikan urutan migration pada DB sejalan dengan migration source; jangan menghapus/mengedit migration yang telah dipakai.
5. Setelah approval, jadwalkan penerapan migration; jangan menjalankan reset atau seeder tanpa persetujuan.
6. Tentukan provisioning API Client purpose `frontend_bff` untuk BFF dan client `developer_api` terpisah untuk developer.
7. Tinjau bearer token lama: middleware sekarang menuntut ability purpose yang eksplisit; token lama mungkin tidak memenuhi konteks dan mungkin perlu login ulang.
8. Siapkan environment vars provisioning akun jika `ProvisionCatalogUsersSeeder` memang akan digunakan. Satu akun hanya dibuat bila empat variabel username/email/password/name tersedia.
9. Setelah Owner menyetujui, verifikasi data dan route runtime dengan prosedur deployment terpisah. Tidak ada migration/seeder/test/API request dijalankan sekarang.

## Permission dan seed

`DatabaseSeeder` memanggil RolePermissionSeeder, KategoriSeeder, ProvisionCatalogUsersSeeder. Role seeder membuat permission katalog dan Developer API secara additive serta mengatur grant role. KategoriSeeder memakai slug idempotent dan menandai kategori seed aktif. State database/permission cache saat ini tidak diketahui.

## Risiko dan status

- Global unique index mungkin berbenturan dengan data existing: `NOT VERIFIED`, perlu preflight.
- Status schema di database dan apakah migration diterapkan: `NOT VERIFIED`.
- Record API Client existing menerima purpose default BFF setelah migration, tetapi akses developer memerlukan purpose Developer API terpisah.
- Tabel data historis dapat tetap berada di database; migration ini bukan instruksi untuk menghapus tabel lain.
- Tak ada perubahan source maupun database yang dilakukan dalam dokumentasi Command ini.