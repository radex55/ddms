# 11 — Backend Static Audit & Frontend Integration Readiness

Audit ini hanya membaca source dan dokumentasi. Tidak ada request API, test, migration, seeder, build, browser check, atau perubahan Frontend yang dijalankan/dilakukan pada Command 03. Perbaikan lanjutan setelah audit tersebut dicatat pada `docs/12-full-stack-static-audit.md`.

## Ringkasan status

| Area | Status | Catatan |
|---|---|---|
| Database dan model | PASS (statis) / NOT VERIFIED (runtime) | Schema baru, FK, relasi, dan unique scope konsisten pada source. Migration belum dijalankan. |
| Spatie Permission | FIXED (statis) / NOT VERIFIED (runtime) | Alias middleware hilang diperbaiki; permission sekarang `equipments.*`; runtime resolution belum dieksekusi. |
| Authentication | PASS (statis) / NOT VERIFIED (runtime) | Route katalog berada di tenant + Sanctum group; 401/403 dipetakan pada handler. HTTP status nyata belum diuji. |
| Multitenancy | PASS (statis) / WARNING | User dengan perangkat daerah di-scope; Admin global memang dapat membaca semua tenant sesuai desain. |
| CRUD dan validasi | PASS (statis) / NOT VERIFIED (runtime) | Validasi request, tenant query, status/kategori, serta unique index ada di source. Hasil runtime tidak diuji. |
| Kontrak API | PASS (statis) / NOT VERIFIED (runtime) | Daftar kategori, daftar peralatan, CRUD, pagination dan envelope tersedia pada route/controller. |
| Approval workflow | PASS (statis) | Controller katalog tidak menggunakan service approval. Modul permintaan tidak diubah pada audit ini. |
| Livewire / Docker | PASS (source unchanged) / NOT VERIFIED (runtime) | Dependency/provider tetap ada; konfigurasi Docker tidak diubah dan daemon tidak tersedia. |
| Kesiapan integrasi Frontend | PASS (kontrak statis) / NOT VERIFIED (runtime) | Bentuk response menyediakan kategori, status, pagination dan pesan validasi yang dibutuhkan. Belum dicoba melalui BFF/browser. |

## A. Database dan relationship

Status: PASS (statis), NOT VERIFIED (migration/runtime).

- `2026_12_16_000001_create_kategori_table.php` membuat `kategori` dengan PK integer konvensi Laravel, `nama`, `slug` unik, `is_active` boolean, dan timestamps.
- `2026_12_16_000002_create_peralatan_table.php` membuat `peralatan` dengan FK `perangkat_daerah_id`, FK `kategori_id`, `kode`, `nama`, `is_active`, dan timestamps.
- Tipe FK adalah `foreignId`, konsisten dengan PK `id` tabel `perangkat_daerah` dan `kategori`.
- Kedua FK menggunakan `restrictOnDelete`; kategori/organisasi yang masih dipakai tidak dapat dihapus melalui database.
- Unique index `peralatan_tenant_kode_unique` pada `(perangkat_daerah_id, kode)` konsisten dengan `Rule::unique` yang dibatasi ke tenant.
- `Peralatan` belongsTo `Kategori` dan `PerangkatDaerah`; `Kategori` dan `PerangkatDaerah` memiliki hasMany ke `Peralatan`.
- Model dan migration memakai nama tabel eksplisit yang sama, serta cast boolean untuk status.
- Migration bersifat additive; tidak ada perubahan/transformasi tabel existing. Source tidak memuat migration kategori/peralatan sebelumnya.
- Migration tidak dijalankan. Kesesuaian aktual dengan database lokal dan seluruh data existing berstatus NOT VERIFIED.

## B. Spatie Permission

Status: FIXED (statis), NOT VERIFIED (runtime).

- Seeder mendaftarkan `equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete` pada guard `web` menggunakan `firstOrCreate`.
- Role `admin` mendapat empat permission katalog; role baru `viewer` diset hanya ke `equipments.view`.
- `developer` dan `operator` tidak diberi permission katalog; seeder secara eksplisit merevoke hanya empat permission `equipments.*` dari kedua role tersebut. Permission lain tidak disentuh oleh revoke tersebut.
- Grant permission role existing menggunakan `givePermissionTo` (additive), untuk menghindari reset permission custom modul lain. Role `god` tetap mendapat permission global sesuai seeder existing, tetapi diblokir dari API oleh `reject.god`.
- Temuan yang diperbaiki: route memakai alias `permission`, tetapi `bootstrap/app.php` sebelumnya hanya mendaftarkan `tenant` dan `reject.god`. Alias `permission` sekarang menunjuk ke class Spatie `PermissionMiddleware` yang tersedia di dependency existing.
- Nama middleware pada setiap route kini sama dengan permission seed.
- KategoriController/PeralatanController turut memeriksa role: baca hanya Admin/Viewer, mutasi hanya Admin. Ini mencegah direct user permission `equipments.*` melewati batas role Viewer.
- Konfigurasi Spatie masih memakai `teams => false`; tidak ada perubahan guard atau fitur teams.
- Seeder tidak dijalankan, sehingga assignment pada database yang sedang digunakan belum diperiksa. Jika versi seeder sebelumnya pernah dijalankan, permission legacy bernama `view peralatan`/`create peralatan`/`update peralatan`/`delete peralatan` dapat tetap ada sebagai row/assignment yang tidak lagi dipakai; tidak dihapus tanpa inspeksi database agar tidak menghapus data permission secara membabi buta.

## C. Authentication dan HTTP status

Status: PASS (alur source), NOT VERIFIED (HTTP runtime).

- Seluruh route `/kategori` dan `/peralatan` berada di dalam group `tenant`, `auth:sanctum`, `reject.god`; tidak ada route katalog terdaftar di luar group itu.
- Tanpa / dengan tenant token invalid, `ValidateTenantToken` mengembalikan JSON 401. Dengan tenant token valid tetapi tanpa Sanctum user, exception handler memetakan `AuthenticationException` API menjadi JSON 401.
- Permission middleware Spatie melempar 403 untuk user tidak memiliki permission; `bootstrap/app.php` mengubah HTTP exception 403 menjadi envelope JSON API.
- ValidationException dipetakan menjadi 422 dengan `errors`; model/route not found menjadi 404.
- Login route dan pengaman existing tidak diubah: tetap `tenant` + `throttle:10,1`; penghitung percobaan gagal serta expiry token tetap dalam `AuthController`.
- Konfigurasi Sanctum tetap guard `web` dan bearer token. BFF menyimpan token upstream di server; tidak ada perubahan pada `auth.php`, `sanctum.php`, atau alur token.
- Pernyataan di atas adalah hasil pembacaan kode, bukan bukti bahwa HTTP runtime telah mengembalikan status tersebut. Status aktual NOT VERIFIED.

## D. Multitenancy

Status: PASS (alur query source), WARNING (akses Admin global), NOT VERIFIED (runtime/data).

- Sumber tenant katalog adalah `users.perangkat_daerah_id` dan `peralatan.perangkat_daerah_id`, bukan `X-Tenant-Token`. Middleware token existing hanya mengidentifikasi API client.
- User tenant-bound: `tenantQuery()` membatasi daftar dan lookup mutasi ke `perangkat_daerah_id` milik user.
- Update dan delete melakukan `findOrFail` setelah tenant scope; ID milik tenant lain tidak ditemukan oleh query tersebut.
- Create oleh user tenant-bound menolak body `perangkat_daerah_id` dan mengisi tenant dari user pada server.
- Admin tenant-bound juga dibatasi ke tenant akun.
- Admin global (`admin` dengan `perangkat_daerah_id` null, sesuai UserSeeder existing) dapat membaca seluruh tenant dan wajib memilih perangkat daerah valid pada create. Saat update, field tenant dilarang sehingga record tidak dapat dipindahkan.
- `kategori` adalah referensi global dan endpoint hanya membaca kategori aktif; tidak ada kolom tenant pada tabel kategori sesuai desain.
- Risiko tersisa: akses baca lintas-tenant Admin global adalah akses elevated yang disengaja. Jika kebijakan bisnis menghendaki Admin tenant-only, role Admin global perlu dipecah/ditautkan ke organisasi sebelum deployment.
- Hasil isolasi database tidak diuji karena pengujian runtime dilarang.

## E. CRUD dan validasi

Status: PASS (statis), NOT VERIFIED (runtime).

- Create: kode, nama, kategori aktif dan `is_active` wajib; Admin global juga wajib memberikan `perangkat_daerah_id` yang ada. User tenant-bound memakai tenant dari akun.
- Read: daftar peralatan diurutkan berdasarkan nama dan memuat kategori serta perangkat daerah. `per_page` divalidasi 1–100; default 25. `page` divalidasi minimum 1 dan Laravel paginator membaca query page.
- Update: lookup lebih dahulu melalui tenant query. Field yang dikirim divalidasi; tenant field dilarang. `Rule::unique` mengabaikan record sendiri hanya jika sedang update, sehingga mempertahankan kode sendiri tidak ditolak.
- Kode tenant lain tidak bentrok; kode record lain dalam tenant sama ditolak oleh validasi dan diperkuat unique index database.
- Delete: lookup tenant-scoped lalu delete langsung; hanya route dengan permission delete dan controller role Admin.
- Controller secara eksplisit mengizinkan read hanya pada role Admin/Viewer dan mutasi hanya pada role Admin, selain Spatie permission middleware. Direct permission untuk Viewer tidak melewati batas role.
- Kategori harus ID valid dan `is_active=true`; status harus memenuhi rule boolean.
- Tidak ada status pending approval, soft-delete, atau dependency ke approval service pada controller katalog.
- Duplicate collision saat unique check dan insert berlomba kini ditangkap khusus berdasarkan constraint tenant-code dan dipetakan menjadi validation error `kode` 422. Pemeriksaan runtime tetap NOT VERIFIED.

## F. Kontrak API dan integrasi Frontend

Status: PASS (statis), NOT VERIFIED (HTTP/BFF runtime).

| Method | Path | Guard | Payload/response penting |
|---|---|---|---|
| GET | `/api/kategori` | `equipments.view` | `data.items`: kategori aktif dengan `id`, `nama`; cukup untuk dropdown tambah/edit. |
| GET | `/api/peralatan?page=1&per_page=25` | `equipments.view` | `data.items` + `data.meta` (`current_page`, `last_page`, `per_page`, `total`). |
| POST | `/api/peralatan` | `equipments.create` | `kode`, `nama`, `kategori_id`, `is_active`; tenant ID hanya untuk Admin global. |
| PUT/PATCH | `/api/peralatan/{id}` | `equipments.update` | Partial update; kode yang tidak berubah diterima. |
| DELETE | `/api/peralatan/{id}` | `equipments.delete` | Hapus langsung, response success/message. |

Item list/detail include `kategori` (`id`, `nama`), `kategori_id`, `is_active`, `perangkat_daerah` (`id`, `nama`), dan tenant ID. Success, validation, 401, 403, 404 menggunakan JSON API response handling existing.

API secara source memenuhi kebutuhan kontrak. Pemeriksaan statis silang Frontend menunjukkan `core/modules/peralatan/pages/default/index.jsx` memanggil endpoint tersebut; `core/server/bff.js` mengizinkan path/method yang sesuai dan, pada Command05, membatasi catalog mutations ke role Admin. Role `viewer` tetap di allowlist login dan hanya dapat GET kategori/daftar. Bentuk response backend sesuai yang dibaca komponen (items/meta, kategori id/nama, is_active, department). BFF/browser runtime masih NOT VERIFIED.

## G. Approval workflow

Status: PASS (statis).

- `PeralatanController` tidak mengimpor atau memanggil `PermintaanService`, policy approval, atau workflow status.
- Create/update/delete menyimpan langsung setelah validasi dan permission middleware.
- Tabel peralatan tidak memiliki kolom status persetujuan.
- Route, controller, service, dan policy permintaan tidak diubah pada static audit ini. Tidak ada instruksi untuk menghapus approval di modul lain.

## H. Livewire dan infrastruktur

Status: PASS (source unchanged), NOT VERIFIED (runtime).

- `composer.json` masih memuat Filament dan Spatie; package provider Livewire terdaftar pada cache package existing.
- Backoffice panel Filament dan route web existing tidak diubah. Tidak ditemukan komponen Livewire khusus katalog yang perlu disesuaikan.
- Docker Compose, Dockerfile, Nginx, Sanctum, `auth.php`, dan tenant middleware tidak diubah pada Command 03.
- Docker daemon tidak aktif pada pemeriksaan sebelumnya; service dan kompatibilitas runtime belum diverifikasi.

## Masalah yang ditemukan dan diperbaiki

1. Alias middleware `permission` belum ada pada `bootstrap/app.php`, padahal routes memakai `permission:...`. Alias Spatie ditambahkan. Tanpa alias, Laravel tidak dapat me-resolve middleware route.
2. Nama permission routes/seeder sebelumnya berupa frasa `view peralatan` dan sejenisnya, berbeda dari kontrak `equipments.view/create/update/delete`. Kode, routes, dan dokumentasi diselaraskan.
3. README backend sebelumnya berisi rencana implementasi, bukan panduan backend aktual. Diganti dengan dokumentasi stack, setup, auth, permission, tenant, schema, endpoint, dan keterbatasan verifikasi.
4. Seeder role existing menggunakan assignment penuh yang berpotensi mengganti permission modul lain. Grant role diubah menjadi additive; revoke terbatas pada permission katalog untuk Developer/Operator, sementara Viewer diset hanya untuk view.
5. Permission middleware saja dapat menerima direct permission user; controller katalog ditambah pemeriksaan role Admin/Viewer untuk baca dan Admin untuk mutasi.

## File yang diubah pada Command 03

- `backend/bootstrap/app.php`
- `backend/database/seeders/RolePermissionSeeder.php`
- `backend/routes/api.php`
- `backend/app/Http/Controllers/Api/PeralatanController.php`
- `backend/app/Http/Controllers/Api/KategoriController.php`
- `backend/README.md`
- `docs/03-target-architecture.md`
- `docs/05-backend-implementation-plan.md`
- `docs/07-api-contract.md`
- `docs/08-authorization-and-multitenancy.md`
- `docs/09-implementation-progress.md`
- `docs/10-change-log.md`
- `docs/11-backend-static-audit.md` (dokumen ini)

Tidak ada file Frontend, Docker, auth, tenant middleware, Sanctum config, atau modul approval yang diubah.

## Risiko yang tersisa dan kesiapan Frontend

- HTTP 401/403/422, migrasi, seeder, permission cache, Eloquent relation, dan query tenant belum diuji runtime; statusnya NOT VERIFIED.
- Database lokal tidak diperiksa atau dimodifikasi. Migration/seeder belum dijalankan.
- Environment host tidak memiliki PHP/Composer dan Docker daemon tidak aktif pada pemeriksaan terdahulu.
- Kesiapan integrasi Frontend: PASS berdasarkan route, response shape, category dropdown endpoint, pagination, status, errors, dan role permissions yang tersedia dalam source. Belum dapat disebut integrasi runtime berhasil; BFF dan browser tetap perlu diperiksa setelah implementasi Frontend dan environment siap.
- Pengujian tidak dijalankan sesuai instruksi.
