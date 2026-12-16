# Frontend — Aplikasi Katalog Peralatan Kantor

Frontend menggunakan React 19, Vite, dan Node.js BFF. Browser mengakses BFF same-origin; browser tidak memanggil Backend secara langsung dan tidak terhubung ke database.

## Struktur aktual

- `core/bootstrap.jsx`: React entry; memuat `CatalogApp.jsx`.
- `core/modules/commons/app/CatalogApp.jsx`: login, session bootstrap, navigasi katalog tunggal, user state, logout, serta pembatasan role Admin/Viewer.
- `core/modules/login/pages/default/index.jsx`: form login.
- `core/modules/peralatan/pages/default/index.jsx`: daftar dan form CRUD katalog, status, pagination, validation, dan confirmation.
- `core/api/api.js`: same-origin `fetch`, CSRF header, JSON serialization, error mapping, dan session-expiry callback.
- `core/helpers/device.js`: identitas device UUID untuk alur login; ini bukan bearer credential.
- `core/server/bff.js`: session map, cookies, CSRF/origin validation, API Client token, upstream bearer proxy, allowlist path/method, dan role gate.
- `core/theme/`: styling shell; modul login/peralatan juga memiliki style lokal.
- `src/`: custom override layer yang dikelola source resolver bila file override tersedia.

Tidak ada route untuk permintaan, pengguna, organisasi, dashboard, atau profil pada aplikasi katalog saat ini.

## Role dan halaman

| Role | Login Frontend | Katalog | Aksi |
|---|---|---|---|
| `admin` | Ya | Melihat daftar | Tambah, ubah, hapus |
| `viewer` | Ya | Melihat daftar | Read-only |
| `developer` | Ditolak | Tidak menggunakan Frontend | Mengakses REST API dan `/backoffice` sesuai kebijakan Backend |

UI role gate hanya untuk pengalaman pengguna. BFF dan Backend tetap menegakkan role/permission. BFF `roleAllowlist` hanya berisi `admin` dan `viewer`.

## Login, session, dan CSRF

1. Browser meminta `GET /api/session`; BFF membuat/mengembalikan CSRF value dan session state.
2. Browser mengirim login ke `POST /api/auth/login`, termasuk device UUID dan CSRF.
3. BFF meneruskan kredensial, `X-Tenant-Token` client purpose `frontend_bff`, dan request ke Laravel `/api/login`.
4. Laravel memvalidasi API Client, user, role, active state, serta membuat Sanctum token dengan ability `frontend-bff`.
5. BFF menyimpan bearer token di `sessions` (`Map` in-memory Node), mengirim cookie HttpOnly `catalog.sid`, cookie CSRF `catalog.csrf`, dan informasi user tanpa token ke browser.
6. Request katalog browser memakai cookie same-origin dan CSRF untuk mutasi. BFF menambahkan Bearer token server-side dan `X-Tenant-Token` saat memanggil REST API.

Browser tidak menyimpan bearer token Backend di localStorage/sessionStorage. Session map in-memory hilang ketika proses Node restart dan tidak dibagi antar-replica; ini merupakan batasan deployment source saat ini.

## API katalog yang digunakan

| Method | URL BFF | Fungsi |
|---|---|---|
| GET | `/api/kategori` | Memuat kategori aktif untuk dropdown |
| GET | `/api/peralatan?page=1&per_page=25` | Memuat daftar dan metadata pagination |
| POST | `/api/peralatan` | Buat item Admin |
| PUT | `/api/peralatan/{id}` | Ubah item Admin |
| DELETE | `/api/peralatan/{id}` | Hapus item Admin setelah konfirmasi |

`CatalogApp` mengambil session/me dan `PeralatanPage` mengambil data melalui `api()`. UI edit menggunakan item dari daftar; Backend tidak memiliki GET detail peralatan. Payload berisi `kode`, `nama`, `kategori_id`, dan boolean `is_active`.

Halaman menyediakan loading, empty, list error/retry, kategori loading/error/empty, form validation errors, success/error notice, delete confirmation, pagination (25 per halaman), dan status aktif/nonaktif. Viewport adaptation didefinisikan di CSS; tampilan visual tidak diuji browser.

## Konfigurasi BFF

`frontend/.env.example` mendokumentasikan:

- `REST_API`: Base URL Backend; Compose mengatur `http://nginx`.
- `TOKEN_TENANT`: token rahasia API Client purpose `frontend_bff` untuk header `X-Tenant-Token`.
- `PUBLIC_ORIGIN` / `PUBLIC_ORIGINS`: origin yang dipercaya.
- `TRUST_PROXY`, `PORT`, `HOST`, `WSS_HOST`, `WSS_PORT`, `VITE_ALLOWED_HOSTS`.

BFF juga menerima fallback `TENANT_TOKEN` pada source. Jangan memberi prefix `VITE_` pada rahasia atau menyimpan token Backend di bundle. `.env.example` masih mempunyai `DOWNLOAD_DIR` dan komentar unduhan sementara, tetapi BFF saat ini tidak membaca variabel tersebut; temuan konfigurasi ini dicatat dan belum diperbaiki.

## Menjalankan

Dari folder `frontend/`:

```sh
npm run dev
```

`npm run dev` menjalankan Node dengan `.env` dan Vite middleware pada port 5173. Untuk produksi, `npm run build` menghasilkan file di `public`, lalu `npm start` menjalankan `core/server/prod.js`. Pemeriksaan file statis tidak menemukan `frontend/public/index.html`; `prod.js` menyatakan startup gagal jika file build itu tidak ada. Build tidak dijalankan pada pekerjaan dokumentasi ini.

Docker Compose juga memulai Node Frontend dan mengarahkan `REST_API` ke Nginx. Frontend environment harus tetap menyediakan `TOKEN_TENANT` ber-purpose `frontend_bff`.

## Batas verifikasi

Source React/BFF, route allowlist, role gate, session, CSRF, dan bentuk payload telah dibaca secara statis. Tidak ada browser test, HTTP request, `npm lint`, atau `npm build` yang dilakukan dalam pekerjaan dokumentasi ini. Session behavior, visual responsive, dan integrasi runtime tetap `NOT VERIFIED`.