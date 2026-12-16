# 06 — Implementasi Frontend dan Integrasi

Frontend source menggunakan React 19, Vite, dan Node.js BFF. Dokumen ini mencatat implementasi aktual, bukan rencana pengembangan.

## Entry dan halaman

- `core/bootstrap.jsx` memuat `CatalogApp.jsx`.
- `core/modules/commons/app/CatalogApp.jsx` memeriksa BFF session, membatasi login ke Admin/Viewer, mengelola logout, serta menampilkan katalog.
- `core/modules/login/pages/default/index.jsx` menyediakan login username/password.
- `core/modules/peralatan/pages/default/index.jsx` menampilkan list, kategori, status aktif, pagination 25 item, form Admin create/edit, validasi dan delete confirmation.
- `core/api/api.js` memakai `fetch` same-origin, cookie, `X-CSRF-Token`, JSON body, `APIError` dan invalidasi session pada 401 protected requests.

Frontend tidak memiliki form untuk identitas organisasi dan tidak menggunakan query database langsung. Form request berisi `kode`, `nama`, `kategori_id`, `is_active`.

## BFF, session, dan CSRF

BFF route server yang dipakai UI: `GET /api/session`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`, ditambah allowlist proxy ke `GET /api/kategori`, GET/POST `/api/peralatan`, dan PUT/PATCH/DELETE `/api/peralatan/{id}`.

BFF memeriksa Origin/Referer untuk mutasi, CSRF double-submit (`catalog.csrf` cookie dan `X-CSRF-Token`), request body, session, role, serta allowlist method/path. Cookie session `catalog.sid` adalah HttpOnly. BFF menyimpan bearer token Backend di `Map` server-side dan menambahkan `X-Tenant-Token`; tidak ada token Backend di localStorage/sessionStorage.

Session store in-memory hilang saat Node restart dan tidak dibagi antar-instance. Skalabilitas session belum disediakan oleh source saat ini.

## Role-based UI

- Admin: aksi tambah/ubah/hapus ditampilkan; otorisasi tetap dipaksakan oleh BFF dan Backend.
- Viewer: daftar saja; BFF memblokir write methods dan Backend memeriksa permission.
- Developer: login Frontend ditolak oleh backend login-purpose matching dan BFF allowlist; akses dilakukan melalui REST API dan `/backoffice`.

## State tampilan

Source menampilkan loading, empty, list error/retry, kategori error/retry/empty, validation errors, operation notice, delete confirmation, status aktif/nonaktif, dan pagination. CSS menyediakan layout desktop/mobile. Visual runtime belum diverifikasi.

## Environment dan run

`frontend/.env.example` mencantumkan `REST_API`, `TOKEN_TENANT`, origin, trust proxy, host/port dan Vite hosts. Docker Compose menetapkan `REST_API=http://nginx`; token `TOKEN_TENANT` harus disediakan secara rahasia untuk API Client purpose `frontend_bff`.

- Development: `npm run dev`.
- Produksi: Vite build menghasilkan file ke `frontend/public`, kemudian `npm start` menjalankan static server/BFF.

Source `prod.js` menghentikan startup jika `public/index.html` tidak ada; inventory statis saat ini tidak menemukan file itu. `.env.example` juga masih memuat `DOWNLOAD_DIR`, walau BFF tak lagi membacanya. Keduanya dicatat sebagai temuan, tidak diperbaiki pada task dokumentasi.

## Status

URL/method/payload dan BFF/backend role-gates ditinjau secara statis. Browser, lint, build, API request, dan runtime session tidak diuji.