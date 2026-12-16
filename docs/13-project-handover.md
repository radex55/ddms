# 13 — Handover Developer

## Ringkasan

Aplikasi terdiri dari Laravel REST API/Filament, React/Vite, dan Node.js BFF. Frontend Admin/Viewer berkomunikasi ke Laravel hanya melalui BFF; Developer menggunakan REST API dan Filament untuk API Client.

## Pahami repository

- `backend/routes/api.php`: route autentikasi dan katalog.
- `backend/bootstrap/app.php`: middleware alias dan JSON exception behavior.
- `backend/app/Http/Middleware/`: token client, role/purpose context, catalog permission.
- `backend/app/Http/Controllers/Api/`: Auth, Kategori, Peralatan.
- `backend/app/Models/`: User, ApiClient, Kategori, Peralatan.
- `backend/database/migrations/`: urutan skema; migration final ditambah oleh cleanup migration.
- `backend/database/seeders/`: role/permission, kategori, optional account provisioning.
- `backend/app/Providers/Filament/BackofficePanelProvider.php`: panel path dan discovery.
- `backend/app/Filament/Resources/ApiClients/`: Developer API Client management.
- `frontend/core/bootstrap.jsx`: entry React.
- `frontend/core/modules/commons/app/CatalogApp.jsx`: login/session/app shell.
- `frontend/core/modules/peralatan/pages/default/`: katalog list/form/styles.
- `frontend/core/api/api.js`: browser HTTP/error/CSRF helper.
- `frontend/core/server/bff.js`: BFF auth/session/proxy/gates.
- `docker-compose.yml`: service topology.

## Role dan Filament

| Kemampuan | Developer | Admin | Viewer |
|---|---|---|---|
| Login Frontend / halaman katalog | Tidak | Ya | Ya |
| Read katalog FE | Tidak | Ya | Ya |
| CRUD katalog FE | Tidak | Ya | Tidak |
| REST API | Ya, sesuai permission | Melalui BFF | Melalui BFF |
| `/backoffice` | Ya | Tidak | Tidak |
| Mengelola API Client Filament | Ya | Tidak | Tidak |

`User::canAccessPanel()` adalah backend gate panel; jangan mengandalkan navigasi tersembunyi. Admin melakukan CRUD melalui Frontend, bukan Filament. Viewer hanya membaca.

## API dan model

Kategori aktif dipakai pada dropdown. List peralatan dipaginasi; Frontend menggunakan data list untuk edit sehingga detail API tidak ada. Payload adalah kode, nama, kategori, active. Kode unik global; validasi dan DB index keduanya relevan. Response memakai `ApiResponse`, pagination `data.meta`, validasi field pada `errors`.

## BFF dan konfigurasi

BFF session adalah in-memory; ini tidak cocok dianggap shared/persistent untuk multi-instance tanpa desain tambahan. `TOKEN_TENANT` harus berupa API Client purpose `frontend_bff`; Developer API harus menggunakan client terpisah. Jangan menaruh token Backend di Vite/browser. CSRF/origin dan route allowlist jangan dilemahkan. Set `REST_API` ke Laravel yang dapat dijangkau BFF (`http://nginx` di Compose).

`frontend/.env.example` masih memiliki entri `DOWNLOAD_DIR` yang tidak dipakai BFF; catatan ini belum diperbaiki.

## Database, seeder, dan rollout

Migration final belum diterapkan. Periksa `docs/14-legacy-cleanup-and-migration-plan.md`: backup dulu, verifikasi kode global unik di data existing, rencanakan provisioning purpose API Client, dan tinjau role/account state. Seeder akun hanya bekerja jika semua `CATALOG_<ROLE>_*` environment tersedia. Tidak ada migration/seeder yang dijalankan saat handover ini.

## Filament API Client

Developer aktif dapat membuka `/backoffice`, membuat API Client dengan purpose `frontend_bff` atau `developer_api`, serta mengubah/merotasi token. Token plaintext hanya ditampilkan pada notifikasi pembuatan/rotasi. Simpan token secara aman. Policy menolak penghapusan API Client.

## Verifikasi dan batas

Source diperiksa statis. Tidak ada test, browser, lint/build, API request, database access atau migration. Ada gap production bundle: `prod.js` meminta `frontend/public/index.html`; file build tersebut tidak ditemukan pada inventory saat dokumentasi ditulis. Runtime dan deployment belum diverifikasi.