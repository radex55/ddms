# 12 — Audit Statis Full-Stack

## Ringkasan

Audit membaca source Frontend, BFF, Backend, migration dan Docker. Tidak ada test, browser, HTTP request, build, lint, migration, seeder, atau database access dilakukan.

| Topik | Statis | Runtime |
|---|---|---|
| Frontend login Admin/Viewer | SOURCE VERIFIED | NOT VERIFIED |
| Penolakan Developer di Frontend | SOURCE VERIFIED (BFF + Backend purpose) | NOT VERIFIED |
| Frontend → BFF → REST API | SOURCE VERIFIED | NOT VERIFIED |
| Developer REST API dan API Client | SOURCE VERIFIED | NOT VERIFIED |
| `/backoffice` Developer-only | SOURCE VERIFIED | NOT VERIFIED |
| CRUD/payload/response | SOURCE VERIFIED | NOT VERIFIED |
| Database final/global unique | Migration source VERIFIED | NOT VERIFIED |
| Visual desktop/mobile | CSS/source VERIFIED | NOT VERIFIED |

## Authentication dan jalur request

```text
Admin/Viewer browser
  -> /api/session dan CSRF cookie
  -> POST /api/auth/login (BFF)
  -> Laravel /api/login + X-Tenant-Token purpose frontend_bff
  -> Sanctum token disimpan pada BFF Map
  -> browser cookie catalog.sid
  -> BFF mem-proxy request dengan Bearer + X-Tenant-Token
  -> Laravel auth/client/permission middleware
```

Developer memakai purpose `developer_api`, Sanctum ability `developer-api` dan permission `api.equipments.manage` pada REST API. Login Developer melalui Frontend ditolak oleh purpose-role check Backend dan role allowlist BFF.

BFF menyimpan session di memory `Map`; session hilang saat restart dan tidak dibagi antar-instance. Cookie `catalog.sid` HttpOnly; CSRF cookie `catalog.csrf` dibaca browser untuk mutasi. BFF memeriksa Origin/Referer, CSRF, route/method, device ID pada login, session, dan role. Backend tetap memeriksa user token, API Client, purpose dan permission.

## Authorization dan Filament

Source role map:

- Developer: API dengan `developer_api` dan `api.equipments.manage`; Filament `/backoffice` hanya jika user aktif dan role developer.
- Admin: frontend BFF dengan semua permission `equipments.*`; mutasi FE hanya Admin.
- Viewer: frontend BFF dengan `equipments.view`; read-only.

`User::canAccessPanel()` dan `ApiClientResource::canAccess()` menegakkan Developer-only panel. Admin dan Viewer tidak memiliki akses `/backoffice`; panel hanya mengelola API Client, bukan katalog. Tidak ada browser login yang dilakukan.

## REST contract dan UI

Frontend memanggil BFF untuk `GET /api/kategori`, `GET /api/peralatan?page=&per_page=`, `POST /api/peralatan`, `PUT /api/peralatan/{id}`, dan `DELETE /api/peralatan/{id}`. List data berisi item kategori/status dan pagination `data.meta`; create/update menghasilkan item pada `data`; duplicate kode menghasilkan `errors.kode` 422. Tidak tersedia endpoint detail peralatan.

Form mengirim `kode`, `nama`, `kategori_id`, `is_active`. Halaman menampilkan loading, empty, list/support error, validation, success/failure notification, pagination, status dan confirmation delete. Viewer tidak menerima aksi mutasi. Browser tidak meng-query database.

## Database dan tenant komunikasi

API Client token mengidentifikasi client komunikasi, bukan organisasi atau user. Tidak ada tenant organisasi pada model akhir katalog. Kode ditargetkan unik global. Migration historis dan cleanup migration membentuk skema tersebut secara berurutan; data actual belum dibaca. Duplicate global code sebelum unique index dipasang adalah risiko migration.

## Temuan mismatch source yang tercatat (tidak diperbaiki)

1. `frontend/.env.example` masih menyebut `DOWNLOAD_DIR` dan download cache, tetapi BFF tidak memakai konfigurasi itu. Status: `NEEDS IMPLEMENTATION` untuk membersihkan contoh environment.
2. `frontend/core/server/prod.js` memerlukan `frontend/public/index.html`. Inventory statis tidak menemukan file tersebut. Build belum dilakukan; production startup memerlukan bundle baru. Status: deployment prerequisite, bukan klaim runtime.
3. Manifest Composer masih memuat Filament Shield dan Media Library; tidak ditemukan pemanggilan aktifnya di `backend/app`. Belum diputuskan apakah aman menghapus package/lockfile. Status: `NEEDS IMPLEMENTATION` setelah dependency review.
4. Role seeder membuat tiga role yang ditetapkan, tetapi isi DB tak diperiksa dan seeder tidak menghapus role manual yang tidak dikenal. Exact role count di database `NOT VERIFIED`.

Temuan didokumentasikan; source dan konfigurasi tidak diubah pada pekerjaan dokumentasi ini.

## Keamanan dan batas audit

Secara statis ada lapisan BFF dan Backend; keberadaan `X-Tenant-Token` saja tidak memenuhi `auth:sanctum`/permission. Tidak dilakukan penetration test atau validasi runtime. Konfigurasi HTTPS/trusted proxy dan shared session storage perlu dinilai untuk deployment produksi. Status aplikasi production-ready tidak dapat disimpulkan dari source review.