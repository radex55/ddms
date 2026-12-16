# 10 — Catatan Perubahan Implementasi

Dokumen ini merangkum kondisi source saat ini, bukan riwayat produk lain.

## Backend

- Memisahkan komunikasi API Client melalui `X-Tenant-Token` dari user Sanctum dan permission resource.
- Menambahkan purpose API Client `frontend_bff` dan `developer_api` pada migration/model/form.
- Memakai role `developer`, `admin`, `viewer`; permission katalog `equipments.*` dan permission Developer API `api.equipments.manage`.
- Route API katalog memakai `client.user` dan `catalog.access`.
- Controller kategori/peralatan melakukan validasi backend, CRUD langsung, pagination, response envelope, dan pemetaan duplicate unique index menjadi 422.
- Model katalog menggunakan relasi kategori saja. Filament panel Developer-only dan API Client resource dipertahankan.
- Migration cleanup menghapus organisasi dari schema final dan menambahkan unique global kode/purpose.

## Frontend dan BFF

- Entry React memuat `CatalogApp`; UI hanya menyediakan login Admin/Viewer dan katalog.
- Halaman katalog memakai HTTP request ke BFF, form CRUD Admin, Viewer read-only, status, pagination, dan state error/empty/loading.
- BFF menyimpan token Backend server-side, memvalidasi CSRF/origin/session, serta membatasi role/path/method.
- Cookies session berganti ke `catalog.sid` dan `catalog.csrf`.
- Source unduhan lama di BFF dihilangkan; `DOWNLOAD_DIR` masih tercantum pada `.env.example` dan dicatat sebagai gap dokumentasi/konfigurasi.
- Bundle build lama tidak tersedia pada inventory `frontend/public`; production server memerlukan build baru.

## Dokumentasi

README root, Backend, Frontend, indeks docs, dokumen 01–14 dan file panduan kerja proyek ditulis ulang agar mencerminkan source sekarang, status migrasi, batas verifikasi, serta temuan yang belum diperbaiki.

## Batas klaim

Tidak ada migration/seeder/database/test/lint/build/browser/API request yang dijalankan pada pekerjaan dokumentasi. Daftar di atas merangkum source yang dibaca, bukan hasil eksekusi.