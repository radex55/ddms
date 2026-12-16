# Backend — Katalog Peralatan Kantor

Backend adalah Laravel REST API dengan Sanctum, Spatie Permission, dan Filament. Seluruh endpoint REST berada di `/api`; panel Developer tersedia di `/backoffice`.

## Arsitektur akses

Request REST yang dilindungi memerlukan `X-Tenant-Token`, Sanctum bearer token, dan konteks API Client yang sesuai. Token tenant di-hash SHA-256 di database. API Client memisahkan tujuan `frontend_bff` dan `developer_api`; token Sanctum memisahkan ability `frontend-bff` dan `developer-api`.

- `frontend_bff`: login hanya untuk `admin` dan `viewer`; dipakai BFF frontend.
- `developer_api`: login hanya untuk `developer`; akses langsung Developer API.
- `X-Tenant-Token` mengenali API Client, bukan menggantikan autentikasi atau permission user.

Tidak ada `ApiClientSeeder` pada source saat ini dan `DatabaseSeeder` tidak membuat row API Client. Middleware `tenant` hanya menerima `X-Tenant-Token` yang hash-nya sudah tercatat pada `api_clients`; nilai token tidak dapat disimpulkan atau diuji dari repository saja. Jangan menganggap contoh token default aktif pada database.

## Role dan permission

Seeder membuat tepat tiga role dan menyinkronkan permission agar dapat dijalankan berulang:

| Role | Permission |
|---|---|
| `developer` | `api.equipments.manage` |
|| `admin` | `equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete`, `users.manage` |
| `viewer` | `equipments.view` |

`catalog.access:{view|create|update|delete}` memeriksa purpose API Client, role, Sanctum ability, dan Spatie permission. `users.manage` hanya diberikan kepada Admin; endpoint pengelolaan pengguna membatasi data ke role `admin`/`viewer`, tidak mengembalikan akun Developer, dan menolak perubahan terhadap akun sendiri yang menurunkan akses atau menghapus akun. Viewer tidak memiliki permission tersebut.
## Akun awal

`DefaultUserSeeder` membuat akun aktif dengan password yang di-hash Laravel:

| Role | Username | Password |
|---|---|---|
| `developer` | `developer` | `developer` |
| `admin` | `admin` | `admin` |
| `viewer` | `viewer` | `viewer` |

Akun demo ini harus diganti sebelum deployment non-lokal. Seeder mengidentifikasi akun berdasarkan username dan menyinkronkan role, sehingga tidak membuat baris akun duplikat ketika dijalankan lagi.

`DatabaseSeeder` hanya memanggil `RolePermissionSeeder`, `DefaultUserSeeder`, dan `KategoriSeeder`; source saat ini tidak membuat API Client otomatis. Akun demo hanya sesuai nilai seeder, bukan bukti akun tersebut ada pada database yang sedang berjalan.
## REST API

Request REST menggunakan `Accept: application/json`. Login perlu `X-Tenant-Token`; endpoint lain memerlukan juga `Authorization: Bearer <Sanctum token>`.

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| POST | `/api/login` | API Client valid | Login; body `username`, `password`, `device_id` UUID, opsional `device_name` |
| POST | `/api/logout` | User terautentikasi | Cabut token aktif |
| GET | `/api/me` | User terautentikasi | Profil dan role |
| GET | `/api/kategori` | Admin, Viewer, Developer API | Daftar kategori aktif |
| GET | `/api/kategori/{id}` | Admin, Viewer, Developer API | Detail kategori; kategori nonaktif disembunyikan dari Viewer |
| POST | `/api/kategori` | Admin, Developer API | Buat kategori: `nama`, `slug`, opsional `is_active` |
| PUT/PATCH | `/api/kategori/{id}` | Admin, Developer API | Perbarui kategori |
| DELETE | `/api/kategori/{id}` | Admin, Developer API | Hapus; ditolak dengan 409 jika kategori masih dipakai peralatan |
| GET | `/api/peralatan` | Admin, Viewer, Developer API | Daftar paginated (`page`, `per_page`) |
| GET | `/api/peralatan/{id}` | Admin, Viewer, Developer API | Detail peralatan |
| POST | `/api/peralatan` | Admin, Developer API | Buat peralatan |
| PUT/PATCH | `/api/peralatan/{id}` | Admin, Developer API | Perbarui peralatan |
| DELETE | `/api/peralatan/{id}` | Admin, Developer API | Hapus peralatan |

Payload peralatan: `kode`, `nama`, `kategori_id`, `is_active`. Kode unik global; kategori harus aktif. Respons API menggunakan envelope `success`, `message`, `data`, dan `errors` bila sesuai. Validasi menghasilkan 422; autentikasi/API Client invalid 401; akses ditolak 403.

### Pengelolaan pengguna

Semua route berikut memerlukan `X-Tenant-Token`, bearer Sanctum, API Client purpose `frontend_bff`, ability `frontend-bff`, role `admin`, dan permission `users.manage`:

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/users?page=1&per_page=15&q=...` | Cari/paginasi; hasil hanya Admin/Viewer |
| POST | `/api/users` | Buat akun; field wajib `nama`, `username`, `email`, `password`, `role`; `is_active` opsional |
| PUT/PATCH | `/api/users/{id}` | Ubah field; password opsional, role hanya `admin`/`viewer` |
| DELETE | `/api/users/{id}` | Hapus akun non-Developer; akun sendiri tidak dapat dihapus |

Username maksimal 50 karakter dan unik; email unik; password minimal 8 karakter. Admin tidak dapat melihat, membuat, mengubah, atau menghapus akun Developer melalui endpoint ini. Backend membatasi target melalui query, bukan hanya validasi form.

BFF berjalan di service Frontend dan memiliki origin/cookie/CSRF routes sendiri. BFF memakai `REST_API` dan `TOKEN_TENANT`/`TENANT_TOKEN` untuk meneruskan request ke Laravel; allowlist BFF mencakup hanya route pengguna di atas dan menolaknya untuk Viewer. Daftar endpoint BFF tidak identik dengan seluruh route REST; bedakan `base_url` Backend dari `bff_base_url` Frontend.

## Filament

Panel Filament `/backoffice` hanya dapat diakses oleh user aktif dengan tepat satu role `developer`; `User::canAccessPanel()` dan setiap Resource menerapkan pemeriksaan Backend. Resource yang tersedia: User, Kategori, Peralatan, API Client, dan Login Throttles. Resource User tidak menampilkan akun Developer dan hanya menyediakan role Admin/Viewer. Admin dan Viewer tidak dapat masuk panel. Login Throttles bukan data CRUD: sumbernya tabel `login_throttles`, identitas disimpan sebagai SHA-256 username/user ID; kegagalan dihitung dalam transaksi dengan `lockForUpdate`, dikunci 24 jam setelah 5 kegagalan, lalu bisa reset otomatis setelah kedaluwarsa atau login berhasil. Filament menampilkan data dan memberi aksi reset/unlock terkonfirmasi; perubahan dikunci di transaksi dan dicatat pada log aplikasi. Selain itu, route login memiliki middleware `throttle:10,1` yang memakai cache store aktif (`CACHE_STORE`, default `database` di `.env.example`); counter middleware tersebut tidak tersimpan di `login_throttles` dan tidak di-reset dari panel.
## Database dan migration

Compose mendefinisikan service MariaDB `mariadb` dengan database `db_ddms`, username `user_ddms`, password `password_ddms`, dan port container `3306` (port host `3307`); root password Compose adalah `root_ddms`. Untuk Laravel di container PHP gunakan `DB_CONNECTION=mysql`, `DB_HOST=mariadb`, `DB_PORT=3306`, `DB_DATABASE=db_ddms`, `DB_USERNAME=user_ddms`, `DB_PASSWORD=password_ddms`. Untuk koneksi dari host gunakan `127.0.0.1:3307`. File `.env.example` Backend saat ini masih default SQLite, jadi nilai MySQL tersebut perlu diatur pada `.env` secara eksplisit. Kredensial ini mengikuti konfigurasi development lokal Compose dan bukan untuk production.

Setiap migration create membuat satu tabel. Tabel katalog:

- `kategori`: id, nama, slug unik, is_active, timestamps.
- `peralatan`: id, kategori_id FK ke `kategori` dengan restrict-on-delete, kode unik global, nama, is_active, timestamps.

Tabel lain yang dipakai aplikasi/framework: `users`, `cache`, `cache_locks`, `sessions`, `password_reset_tokens`, `jobs`, `job_batches`, `failed_jobs`, `personal_access_tokens`, `permissions`, `roles`, `model_has_permissions`, `model_has_roles`, `role_has_permissions`, `login_throttles`, `api_clients`.

`api_clients.created_by` nullable FK ke `users`; `token_hash` dan `client_key` unik. Spatie teams nonaktif. Tidak ada kolom organisasi pada tabel/model bisnis katalog.

## Postman

Impor `../docs/postman.json`. Collection memisahkan `base_url` Backend dari `bff_base_url` Frontend. User management memiliki skenario REST dan BFF untuk login Admin, daftar/pencarian, create/update/delete, serta penolakan Viewer. Buat/select Postman Environment agar cookie BFF dan variable token/record dapat disimpan. Seeder `DatabaseSeeder` saat ini tidak membuat API Client; isi `tenant_token` dan `developer_tenant_token` dengan token valid yang tersedia pada environment, jangan memakai nilai tebakan.
## Batas verifikasi

Dokumen ini mencerminkan source dan konfigurasi. Tidak ada database, migration, seeder, test, build, lint, atau HTTP request yang dijalankan untuk refaktor ini; runtime dan schema terpasang belum diverifikasi.
