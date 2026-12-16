# 04 — Desain Database

## Skema katalog akhir menurut migration source

### `kategori`

| Kolom | Tipe / aturan source |
|---|---|
| `id` | BIGINT unsigned auto-increment primary key |
| `nama` | VARCHAR(100), required |
| `slug` | VARCHAR(120), unique |
| `is_active` | BOOLEAN, default `true` |
| `created_at`, `updated_at` | timestamps |

### `peralatan`

| Kolom | Tipe / aturan source |
|---|---|
| `id` | BIGINT unsigned auto-increment primary key |
| `kategori_id` | BIGINT unsigned, FK ke `kategori.id`, restrict delete |
| `kode` | VARCHAR(50), global unique index `peralatan_kode_unique` |
| `nama` | VARCHAR(150), required |
| `is_active` | BOOLEAN, default `true` |
| `created_at`, `updated_at` | timestamps |

Relasi model: `Peralatan belongsTo Kategori`; `Kategori hasMany Peralatan`. Status keduanya di-cast boolean. Kategori tidak dihapus jika masih direferensikan oleh peralatan karena FK restrict.

## API Client

Tabel `api_clients` menyimpan `name`, `client_key` unique, `token_hash` unique, `is_active`, `expires_at`, `last_used_at`, `created_by`, timestamps. Migration lanjutan menambahkan `purpose` VARCHAR(32), default `frontend_bff`; source mengenali `frontend_bff` dan `developer_api`. Token plaintext tidak disimpan; model menyembunyikan `token_hash`.

## Index dan constraint

- `kategori.slug`: unique.
- `peralatan.kode`: unique global setelah migration cleanup.
- `peralatan.kategori_id`: foreign key dengan `restrictOnDelete`; migration source tidak mendefinisikan index business tambahan secara eksplisit selain dukungan FK database.
- API Client `client_key` dan `token_hash`: unique; `is_active` di-index pada migration awal.

## Seeder

`KategoriSeeder` memakai `updateOrCreate` berdasarkan slug untuk enam kategori source dan menetapkan aktif. `DatabaseSeeder` memanggil RolePermissionSeeder, KategoriSeeder, dan ProvisionCatalogUsersSeeder. Seeder akun memerlukan empat variabel environment untuk masing-masing role (`USERNAME`, `EMAIL`, `PASSWORD`, `NAME`) dan melewati akun jika ada yang tidak tersedia.

## Migration dan status database

Migration awal tabel peralatan menyimpan foreign key organisasi dan unique komposit; migration `2026_12_17_000001_remove_organization_tenant_and_scope_api_clients.php` melepas field/index tersebut, menambah unique global `kode`, dan menambahkan purpose API Client. Kolom itu bukan bagian dari model atau API katalog akhir; controller secara eksplisit melarang atribut organisasi pada payload.

Migration belum dijalankan. Existing database dapat gagal ketika unique global ditambahkan jika kode sama dipakai lebih dari sekali pada record lama. Periksa data/backup dan rencana pemetaan sebelum deployment; jangan menganggap schema aktual telah sesuai dengan model.