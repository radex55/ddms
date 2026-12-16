# 01 — Analisis Proyek

## Tujuan aplikasi

Aplikasi Katalog Peralatan Kantor menyediakan satu daftar peralatan yang dikategorikan dan dapat dikelola Admin. Viewer menggunakan daftar secara read-only. Developer berfokus pada integrasi API dan pengelolaan API Client, bukan Frontend katalog.

## Ruang lingkup source saat ini

Termasuk:
- Login Admin/Viewer di Frontend.
- Daftar peralatan dan kategori melalui REST API via BFF.
- CRUD langsung untuk Admin; Viewer hanya membaca.
- API Client purpose terpisah untuk Frontend BFF dan Developer API.
- Filament `/backoffice` untuk Developer mengelola API Client.

Tidak termasuk:
- Approval workflow.
- Tenant organisasi untuk data katalog.
- Halaman detail terpisah.
- CRUD katalog melalui Filament.
- Login Developer ke Frontend.

## Pengguna dan hak akses

| Pengguna | Kegunaan |
|---|---|
| Developer | REST API dengan permission API developer; Filament `/backoffice` untuk API Client. Tidak login Frontend. |
| Admin | Frontend melalui BFF untuk melihat dan CRUD katalog. Tidak mengakses `/backoffice`. |
| Viewer | Frontend melalui BFF untuk membaca katalog. Tidak mengakses `/backoffice`. |

## Fitur katalog

Kategori menyediakan `nama`, `slug`, `is_active`. Peralatan menyimpan `kode`, `nama`, `kategori_id`, `is_active`. Kode wajib dan unik global; nama dan kategori wajib; kategori harus aktif. Backend adalah sumber validasi. Frontend menyediakan loading, empty, error/retry, field validation, success/error notification, pagination, serta konfirmasi hapus.

## Teknologi dan struktur

- Backend: Laravel 13 / PHP 8.5, Sanctum, Spatie Permission, Filament 5.
- Frontend: React 19, Vite, Node.js BFF.
- Database: MariaDB melalui Compose; `.env.example` Backend default ke SQLite.
- Infra: Docker Compose, Nginx, PHP-FPM.
- Source utama: `backend/app`, `backend/routes`, `backend/database`; `frontend/core/bootstrap.jsx`, `frontend/core/modules`, `frontend/core/api`, `frontend/core/server`.

## Batasan dan status pemeriksaan

Login dan API Client bergantung pada konfigurasi token server-side. Seeder user hanya membuat akun ketika seluruh variabel `CATALOG_<ROLE>_*` disediakan. Migration global unique kode berisiko gagal jika data lama masih memiliki kode duplikat. Keberadaan role/data di database, konfigurasi deployment, behavior API, dan UI browser belum diverifikasi. Tidak ada test/build/migration/seeder/database access pada tugas dokumentasi ini.