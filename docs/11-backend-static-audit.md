# 11 — Audit Statis Backend

## Cakupan dan status

Pemeriksaan membaca model, route, controller, middleware, migration, seeder, Filament resource/policy, dan konfigurasi Laravel. Tidak ada PHP runtime, HTTP request, test, database, migration, atau seeder yang dijalankan.

| Area | Status statis | Runtime |
|---|---|---|
| Role dan permission | SOURCE VERIFIED | NOT VERIFIED |
| Auth Sanctum dan API Client | SOURCE VERIFIED | NOT VERIFIED |
| Katalog REST API | SOURCE VERIFIED | NOT VERIFIED |
| Filament `/backoffice` | SOURCE VERIFIED | NOT VERIFIED |
| Final schema dari migration | SOURCE VERIFIED | NOT VERIFIED |
| Data existing/role assignments | Tidak dapat dipastikan | NOT VERIFIED |

## Authentication dan identity

Login API ada pada `routes/api.php` di middleware `tenant` dan `throttle:10,1`. Controller menerima username/password/device UUID/name; login throttle internal menghitung kegagalan dan mengunci akun setelah lima kali gagal selama 24 jam. Purpose-role mismatch menghasilkan 403. Token berlaku 30 hari pada source.

API request protected memakai `tenant`, `auth:sanctum`, `client.user`. `ValidateTenantToken` memvalidasi hash dan status/expiry/purpose API Client. `EnsureApiUserContext` mensyaratkan satu role, user aktif, purpose-role cocok dan ability Sanctum eksplisit. User, API Client, dan permission dipisahkan dalam jalur authorization.

## Permission dan API authorization

`RolePermissionSeeder` mendefinisikan tiga role aplikasi serta empat permission katalog dan `api.equipments.manage`. `AuthorizeEquipmentAccess` membatasi BFF Admin/Viewer berdasarkan permission; Viewer hanya view. Developer API disyaratkan memakai role Developer, purpose `developer_api`, ability `developer-api`, dan `api.equipments.manage`. Controller mutasi memiliki pemeriksaan role tambahan.

Seeder memakai grant additive untuk permissions katalog. Ia tidak menghapus sembarang role manual yang tidak dikenal oleh seed logic. Karena database tidak diperiksa, tidak dapat dipastikan existing database hanya memuat tiga role (`NOT VERIFIED`; bila kebijakan mewajibkan exact count, perlu preflight/migrasi data terpisah).

## REST API dan response

Source route menyajikan kategori, list peralatan, POST, PUT/PATCH, DELETE serta auth `/login`, `/logout`, `/me`. Tidak ada show route peralatan. Controller memvalidasi kategori aktif, tipe/status, nama, dan unique global code. Update unique rule meng-ignore ID record sendiri. Duplicate database unique collision untuk index global dipetakan ke 422 `errors.kode`.

`ApiResponse` meletakkan `items` dan `meta` di dalam `data`; API exception handler mengubah validation/auth/authorization/not-found/server failures menjadi JSON envelope. Runtime status belum diuji.

## Filament `/backoffice`

`BackofficePanelProvider` menetapkan path `/backoffice`. `User::canAccessPanel()` hanya mengizinkan user aktif dengan role `developer`; `ApiClientResource::canAccess()` juga memeriksa role itu. `ApiClientPolicy` membolehkan view/create/update dan menolak delete. API Client create/rotate menampilkan plaintext token satu kali melalui notifikasi, sedangkan model menyembunyikan hash token. Admin dan Viewer tidak memperoleh akses Filament berdasarkan source policy/model.

## Database/migration

Skema final yang dibentuk migration: kategori dengan nama/slug/active; peralatan dengan kategori, kode unik global, nama dan active. Migration sebelumnya dalam urutan masih membuat kolom organisasi pada tabel peralatan; migration cleanup lanjutan menjatuhkannya, menghapus binding organisasi user, menambah unique global dan menambah purpose API Client. Seluruh migration historical diperlukan untuk urutan schema; jangan mengedit histori tanpa rencana.

Risiko: global unique dapat gagal jika data lama memiliki kode sama. Migration up tidak berisi pemetaan/merge record duplikat; perlu backup dan preflight database sebelum penerapan. No database access dilakukan.

## Temuan source/config yang belum diperbaiki

- `frontend/.env.example` masih mencantumkan `DOWNLOAD_DIR` dan komentar unduhan, sementara source BFF tidak membaca variabel tersebut (`NEEDS IMPLEMENTATION`: rapikan contoh konfigurasi setelah instruksi).
- Composer manifest masih memerlukan Filament Shield dan Media Library, tetapi pencarian statis pada `backend/app` tidak menemukan pemakaian aktif. Keputusan dependency/lockfile cleanup belum dilakukan (`NEEDS IMPLEMENTATION` setelah review dependency penuh).
- Tidak ada akun/default password di dokumentasi; seeder provisioning mengharuskan environment vars per akun. Nilai deployment belum diverifikasi.

## Batas

SOURCE VERIFIED berarti simbol dan alur terlihat dalam source. Tidak menyatakan seeder/permission rows terpasang, request berhasil, atau migration cocok dengan database existing.