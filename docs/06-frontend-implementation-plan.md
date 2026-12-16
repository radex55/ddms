# 06 — Frontend Implementation & API Integration

## Phase A — Analisis Frontend Existing

Project menggunakan React 19 + Vite dengan router pathname internal. Shell, session, navigasi, dan lazy page registry berada di `core/modules/commons/app/App.jsx`; route path berada di `core/helpers/routes.js`. Request browser memakai `core/api/api.js` ke same-origin Node BFF. BFF mengelola cookie session/CSRF, bearer token upstream server-side, tenant token server-side, dan method/path allowlist.

Halaman existing memakai layout/theme umum, tabel server-paged, `SearchableSelect`, modal, toast, loading states, dan mobile styling. Modul katalog sudah terdaftar sebagai lazy page pada `/peralatan`; BFF juga sudah mengizinkan endpoint katalog dan role `viewer`. Komponen API lama dipakai kembali; tidak ada framework, dependency, atau project baru.

## File plan dan scope perubahan

| File | Rencana |
|---|---|
| `core/modules/peralatan/pages/default/index.jsx` | Menyempurnakan halaman katalog yang sudah ada: nomor baris, loading/error data pendukung, retry, disable aksi ketika opsi form belum siap, blok double-submit. |
| `core/modules/peralatan/pages/default/style.css` | Menyesuaikan layout alert field/error pada desktop dan notice opsi form pada mobile. |
| `frontend/README.md` | Mengganti petunjuk SPPPAPD yang usang dengan panduan katalog, environment, auth, BFF, API, dan role. |
| `docs/06-frontend-implementation-plan.md`, `docs/09-implementation-progress.md`, `docs/10-change-log.md` | Mencatat integrasi yang benar-benar ada dan batas verifikasi. |

`App.jsx`, `routes.js`, `api.js`, dan `bff.js` diperiksa dan tidak perlu diubah pada tahap ini: route, lazy load, API helper, login role allowlist, serta method/path allowlist telah sesuai dengan kebutuhan Backend aktual. File Backend tidak diubah.

## Phase B — Kontrak API aktual

Backend routes mengonfirmasi GET `/api/kategori`, GET/POST `/api/peralatan`, PUT/PATCH/DELETE `/api/peralatan/{id}`; semua route berada di tenant + Sanctum group dan memakai permission `equipments.*`. Controller kategori menyediakan `data.items` `{id,nama}` untuk kategori aktif. Controller daftar mengembalikan `data.items`, kategori/status/perangkat daerah per item, dan `data.meta` pagination. Validation error berada di `errors`; BFF meneruskan 401/403/422 dengan bentuk yang bisa dibaca API helper.

Halaman memakai `api()` same-origin, cookie/session Sanctum BFF, device ID, dan CSRF header untuk mutasi. Tidak ada token yang disimpan di browser storage dan tidak ada akses database langsung.

## Phase C–F — Perilaku halaman

- GET daftar peralatan menggunakan `page` dan `per_page`; nomor baris kontinu mengikuti halaman.
- GET kategori dipakai untuk dropdown create/edit. Admin global juga memuat daftar perangkat daerah untuk create; akun tenant-bound tidak mengirim tenant ID buatan user.
- Admin melihat tombol tambah/edit/hapus. Viewer hanya daftar. Kondisi UI bukan pengganti pemeriksaan role/permission dan tenant pada Backend.
- Form create/edit mengirim `kode`, `nama`, `kategori_id`, `is_active` boolean; create Admin global menambah `perangkat_daerah_id`. Kode lama tetap dikirim pada edit; unique validation tetap milik Backend.
- Mutasi menampilkan validasi/error dari API, men-disable submit untuk cegah double submission, loading, dan notifikasi hasil.
- Delete memakai `window.confirm`, menampilkan progress, lalu memuat ulang halaman/halaman sebelumnya bila item terakhir terhapus.
- Tidak ada halaman detail katalog, search, filter, registrasi, lupa password, atau modul lain.

## Phase G — UI/UX dan responsive

Halaman memakai theme aplikasi, tabel yang adaptif, badge status aktif/nonaktif, form dua kolom di desktop dan satu kolom di ponsel, empty/loading/error state, retry untuk list dan data kategori/perangkat daerah, serta pesan bila pilihan form belum tersedia. Pada viewport kecil, tabel berubah menjadi layout baris berbasis label.

## Pemeriksaan source dan batasan

Secara statis, URL/method, response mapping, pagination, kategori, status, form ID, delete URL, BFF allowlist, role allowlist, session/CSRF, dan BFF Admin-only mutation gate telah dicocokkan ke Backend. API 401 pada protected route memicu invalidasi sesi; 401 pada login tidak menghapus sesi. 403/422 ditampilkan sebagai error. Request list diberi sequence guard supaya response lama tidak mengganti halaman terbaru.

Pemeriksaan ESLint yang dijalankan sebelumnya setelah perubahan frontend melaporkan satu error `react-hooks/set-state-in-effect` dan satu unused-disable warning pada effect list. Tidak dijalankan ulang saat finalisasi karena dilarang; status lint belum bersih.

Tidak ada pengujian otomatis/manual, browser check, build, migration, atau seeder yang dijalankan. Kesesuaian tampilan aktual, respons API runtime, dan konfigurasi deployment masih NOT VERIFIED.

