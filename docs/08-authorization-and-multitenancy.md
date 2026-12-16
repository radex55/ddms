# 08 — Role, Authorization, dan Tenant Komunikasi

## Matriks akses wajib

| Kemampuan | Developer | Admin | Viewer |
|---|---|---|---|
| Login Frontend | Tidak | Ya | Ya |
| Halaman katalog / melihat via FE | Tidak | Ya | Ya |
| Tambah peralatan via FE | Tidak | Ya | Tidak |
| Ubah peralatan via FE | Tidak | Ya | Tidak |
| Hapus peralatan via FE | Tidak | Ya | Tidak |
| REST API | Ya, dengan autentikasi/permission Developer | Melalui BFF | Melalui BFF |
| `/backoffice` | Ya | Tidak | Tidak |
| Kelola API Client via Filament | Ya | Tidak | Tidak |

Source enforcement untuk panel: `User::canAccessPanel()` mensyaratkan user aktif dan role `developer`; `ApiClientResource::canAccess()` juga mensyaratkan Developer. Admin/Viewer tidak mendapat akses panel. Ini pemeriksaan statis, bukan login runtime.

## Permission dan token ability

Permission katalog yang dibuat seeder:

- `equipments.view`
- `equipments.create`
- `equipments.update`
- `equipments.delete`

Pemetaan source: Admin mendapat empat permission; Viewer hanya view; Developer mendapat `api.equipments.manage`. Developer tidak otomatis menjadi Admin. `AuthorizeEquipmentAccess` menggabungkan konteks API Client, role, Sanctum ability, dan permission; controller mutasi juga memeriksa role Admin atau Developer dengan API permission.

Token Sanctum yang dibuat AuthController diberi ability `frontend-bff` untuk Admin/Viewer dan `developer-api` untuk Developer. Middleware `EnsureApiUserContext` mensyaratkan role tunggal, user aktif, purpose client yang sesuai, dan ability yang cocok.

## Pemisahan identitas

1. **Identitas pengguna**: akun `User` terautentikasi dengan Sanctum dan memiliki tepat satu role aplikasi.
2. **Identitas client komunikasi**: token hash API Client pada header `X-Tenant-Token`, dicocokkan oleh `ValidateTenantToken`; purpose membedakan BFF dan Developer API.
3. **Hak akses resource**: Spatie permission, role gate, dan token ability pada endpoint.

Ketiganya tidak dapat digantikan satu sama lain. `X-Tenant-Token` saja tidak cukup untuk membuka data: route protected juga memerlukan bearer user/token dan permission yang relevan.

## Alur Frontend/BFF

Browser memakai cookie session HttpOnly `catalog.sid` dan token CSRF `catalog.csrf`. BFF memvalidasi origin, CSRF untuk mutasi, session, role allowlist (`admin`, `viewer`), serta path/method allowlist. BFF meneruskan Bearer token server-side bersama `X-Tenant-Token` untuk API Client `frontend_bff`. Token Backend tidak dikirim ke browser. BFF session disimpan di memory map; restart Node dapat menghilangkan session.

## Alur Developer

Developer memperoleh token lewat API Client purpose `developer_api`; Sanctum ability dan `api.equipments.manage` memberi akses katalog API sesuai source. Developer tidak login Frontend. Developer dapat masuk `/backoffice` untuk pengelolaan API Client; resource hanya memperbolehkan view/create/update, sedangkan delete policy false.

## Batas database

Model final kategori/peralatan tidak memiliki relasi tenant organisasi. Kode unik global. Migration awal historis masih memuat kolom organisasi, lalu migration cleanup menghapusnya pada skema final. Migration dan existing database belum diperiksa runtime.

## Temuan belum dapat dipastikan

Seeder mendefinisikan tiga role aplikasi; database tidak diperiksa, sehingga tidak dapat dipastikan apakah existing database memiliki row role tambahan atau apakah assignment permission aktual sesuai. Jika kebijakan mengharuskan database hanya mempunyai tepat tiga row role, lakukan pemeriksaan/migrasi data terpisah sebelum deployment (`NEEDS IMPLEMENTATION` bila ditemukan row tambahan).