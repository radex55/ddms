# Frontend — Katalog Peralatan Kantor

Frontend project existing memakai React 19, Vite, dan Node BFF. Modul katalog ditambahkan pada struktur yang sudah ada; browser tidak mengakses database secara langsung dan semua API katalog memakai request same-origin melalui BFF.

## Struktur

- `core/bootstrap.jsx`: entry React.
- `core/modules/commons/app/App.jsx`: shell, session, navigasi, lazy page loading dan role-aware navigation.
- `core/helpers/routes.js`: router pathname internal, termasuk `/peralatan`.
- `core/api/api.js`: HTTP helper berbasis `fetch`, cookie same-origin, CSRF untuk mutasi, dan normalisasi `APIError`.
- `core/modules/peralatan/pages/default/index.jsx`: halaman daftar, form create/edit, pagination, status, dan konfirmasi delete.
- `core/modules/peralatan/pages/default/style.css`: styling modul dan layout responsive.
- `core/server/bff.js`: Node BFF, session/token, CSRF, proxy API, serta allowlist path/method.
- `core/theme/`: design system dan styling aplikasi existing.
- `src/`: lokasi override lokal yang dipilih oleh source resolver sebelum fallback ke `core/`.

Komponen dan helper existing tetap dipakai untuk routing, session, API request, toast, ikon, tema, dan BFF. Tidak ada framework atau dependency baru.

## Environment

Salin `frontend/.env.example` menjadi `frontend/.env` bila file lokal belum tersedia. Konfigurasi server-only yang relevan:

- `REST_API`: base URL Laravel yang diakses BFF. Dalam Docker Compose gunakan `http://nginx`; jika BFF dijalankan dari host gunakan URL backend yang dapat dijangkau dari host.
- `TOKEN_TENANT`: tenant API Client token yang dikirim BFF sebagai `X-Tenant-Token` ke Laravel.
- `PUBLIC_ORIGIN` / `PUBLIC_ORIGINS`: origin publik yang diizinkan bila deployment memerlukannya.
- `TRUST_PROXY`: aktifkan hanya saat berjalan di belakang reverse proxy tepercaya.
- `PORT` dan `HOST`: listener Node BFF.

`TOKEN_TENANT` adalah rahasia server. Jangan memberi prefix `VITE_`, memasukkannya ke source/client bundle, atau meng-commit `.env`. Bearer token Laravel disimpan dalam session map BFF, bukan `localStorage` browser.

## Menjalankan

Dari folder `frontend/`:

```sh
npm run dev
```

Aplikasi development tersedia pada `http://localhost:5173` (default project). Server produksi existing menggunakan `npm run build` lalu `npm start`; build tidak dijalankan selama pekerjaan ini.

Untuk Docker, jalankan dari root project:

```sh
docker compose up -d --build
```

Compose menjalankan frontend Node, memasang dependency sesuai command service, dan mengarahkan `REST_API` ke Nginx. Konfigurasi database/backend tetap mengikuti `backend/README.md` dan `docker-compose.yml`.

## Authentication dan request

1. Browser meminta `/api/session` untuk membaca/menyiapkan cookie sesi dan CSRF.
2. Login dikirim ke endpoint BFF same-origin `/api/auth/login`; BFF meneruskan kredensial/device ID dan tenant token ke Laravel `/api/login`.
3. Laravel mengembalikan Sanctum bearer token; BFF menyimpannya di server dan mengirim cookie sesi HttpOnly ke browser.
4. Semua request katalog dari browser membawa cookie same-origin. BFF menambahkan bearer token dan `X-Tenant-Token`; request mutasi juga membutuhkan CSRF token.
5. BFF memvalidasi origin, CSRF, session, allowlist endpoint/method, dan role katalog sebelum proxy. Tidak ada koneksi database dari Frontend.

`core/api/api.js` menangani HTTP 401 (protected request memicu invalidasi session; 401 login kredensial tidak dianggap session expired), 403 (akses), 422 (validasi), jaringan, dan error server sebagai `APIError`.

## API katalog yang dikonsumsi

|| Method | Endpoint | Pemakaian |
|---|---|---|---|
| GET | `/api/kategori` | Memuat kategori aktif untuk dropdown |
| GET | `/api/peralatan?page=1&per_page=25` | Memuat list dan metadata pagination |
| POST | `/api/peralatan` | Tambah item |
| PUT | `/api/peralatan/{id}` | Ubah item |
| DELETE | `/api/peralatan/{id}` | Hapus setelah konfirmasi |

Backend mengembalikan envelope `success`, `message`, `data`, dan `errors` bila validasi gagal. `data.items` berisi daftar; pagination berada di `data.meta`. Item memuat kode, nama, kategori, `is_active`, dan perangkat daerah. Kode duplikat/kategori tidak valid ditampilkan dari validation response backend. Tidak ada validasi unique yang hanya mengandalkan Frontend.

Admin global mengirim `perangkat_daerah_id` saat membuat item karena akun admin existing tidak terikat ke tenant. User tenant-bound tidak memilih tenant sendiri; server menentukan organisasinya. Kategori bersifat global. Tenant scope dan authorization tetap dilakukan backend.

## Permission dan UI

- Role `admin`: tombol tambah/edit/hapus terlihat jika tersedia pada user session.
- Role `viewer`: hanya menampilkan daftar peralatan, tanpa aksi mutasi dan tanpa menu domain lain.
- BFF mengizinkan role `viewer` untuk login dan read kategori/daftar, lalu memblokir POST/PUT/PATCH/DELETE katalog bagi Viewer; role `admin` memiliki akses sesuai allowlist.
- Backend tetap sumber otorisasi utama melalui permission Spatie (`equipments.view/create/update/delete`), pemeriksaan role controller dan tenant query.

Halaman `/peralatan` menyediakan loading, empty, error/retry, pagination, pesan validasi, status aktif/nonaktif, pesan hasil operasi, dan dialog konfirmasi penghapusan. Nomor baris mengikuti posisi pagination. Layout tabel berubah menjadi kartu baris pada viewport kecil.

## Batas verifikasi

Tidak ada PHPUnit, Pest, test otomatis, manual testing, browser check, build, migration, atau seeder yang dijalankan sesuai instruksi. Pemeriksaan statis `npm run lint` lulus; ini bukan bukti runtime. README ini menjelaskan integrasi berdasarkan source yang diperiksa; perilaku runtime API/UI belum diverifikasi dalam sesi ini.

