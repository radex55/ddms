# 12 — Full Stack Static Audit & Integration Review

Audit final ini membaca source, konfigurasi, dan dokumentasi saja. Tidak ada HTTP request, pengujian, build, migration, seeder, atau akses database yang dijalankan pada Command 06. Status PASS/FIXED di bawah hanya berarti source konsisten secara statis; bukan bukti runtime.

## Ringkasan status

| Area | Status | Catatan |
|---|---|---|
| Authentication | PASS (statis) / NOT VERIFIED (runtime) | Alur browser–BFF–Sanctum dapat ditelusuri di source. HTTP runtime belum diverifikasi. |
| Authorization | PASS (statis) / NOT VERIFIED (runtime) | Spatie permissions, controller role checks, serta BFF mutation gate sejalan untuk Admin/Viewer. |
| Multitenancy | PASS (statis) / WARNING | User tenant-bound memakai `perangkat_daerah_id`; Admin global memang dapat membaca seluruh tenant. Database tidak diakses. |
| REST API dan BFF | PASS (statis) / NOT VERIFIED (runtime) | Path, method, payload, response envelope, auth header, dan BFF allowlist sesuai source. |
| CRUD | PASS (statis) / NOT VERIFIED (runtime) | Controller, form, BFF dan unique constraint dapat ditelusuri; tidak dieksekusi. |
| Kategori | PASS (statis) / NOT VERIFIED (runtime) | Seeder, endpoint, dropdown, dan validasi kategori aktif cocok. Seeder tidak dijalankan. |
| Error handling | FIXED (statis) / NOT VERIFIED (runtime) | 401 protected-route invalidasi session; unique race khusus dipetakan ke 422. |
| Security | PASS (source review) / WARNING | Tidak ada risiko bypass pada jalur katalog yang terlihat; session BFF in-memory dan konfigurasi HTTPS/proxy tetap perlu perhatian. |
| Responsive UI | PASS (source review) / NOT VERIFIED (visual runtime) | CSS memiliki breakpoint desktop/mobile; tampilan tidak diperiksa di browser. |
| Dokumentasi | FIXED | README root lama dan indeks docs diselaraskan; dibuat audit full-stack serta handover. |

## 1. Authentication flow

Alur yang ditemukan:

```text
Browser login
  -> core/api/api.js: same-origin fetch + X-Device-ID + CSRF
  -> Node BFF /api/auth/login
  -> Laravel POST /api/login (tenant + throttle:10,1)
  -> Sanctum bearer token
  -> BFF session map dan cookie spppapd.sid
  -> protected browser request
  -> BFF bearer + X-Tenant-Token ke Laravel
```

- `core/api/api.js` mengirim `credentials: 'same-origin'`, `cache: 'no-store'`, `X-Device-ID`, dan `X-CSRF-Token` untuk request non-GET.
- `core/server/bff.js` mengecek origin, session, CSRF, dan format device ID. Login memverifikasi body `device_id` sama dengan header `X-Device-ID`.
- BFF meneruskan login ke `/api/login`. `upstream()` menambahkan `X-Tenant-Token`; pada request terautentikasi ia juga menambahkan `Authorization: Bearer ...` dari session server. Header CSRF tidak diteruskan ke Laravel karena BFF memvalidasinya pada batas browser-to-BFF; upstream memakai bearer token.
- Backend login berada pada middleware `tenant` dan `throttle:10,1`; penghitung kegagalan/expiry token existing berada di `AuthController` dan tidak berubah pada finalisasi ini.
- Viewer diizinkan di `roleAllowlist` BFF. Backend `UserController` mengizinkan role viewer dan meminta perangkat daerah untuk akun viewer.
- Session BFF berumur 8 jam, disimpan dalam `Map` proses Node. Cookie session HttpOnly, SameSite=Lax, Secure ketika request HTTPS dikenali. Cookie CSRF non-HttpOnly agar helper browser dapat mengirim tokennya.
- Token Laravel tidak dikirim dalam response login ke browser dan tidak disimpan di localStorage. Device ID disimpan browser sebagai UUID, bukan credential.
- Perbaikan Command05: protected API 401 memicu handler invalidasi session di API helper, termasuk saat BFF tidak menyertakan flag `sessionExpired`; 401 pada `/api/auth/login` dan `/api/session` tidak diperlakukan sebagai sesi yang kadaluarsa.
- Status: alur source PASS; HTTP/cookie behavior NOT VERIFIED runtime.

## 2. Authorization matrix

| Aksi | Admin | Viewer |
|---|---|---|
| Melihat peralatan | Ya | Ya |
| Melihat kategori | Ya | Ya |
| Menambah peralatan | Ya | Tidak |
| Mengubah peralatan | Ya | Tidak |
| Menghapus peralatan | Ya | Tidak |

- Permission Spatie guard `web`: `equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete`.
- Route Laravel memasang permission yang sesuai; `PermissionMiddleware` terdaftar pada alias `permission` di `bootstrap/app.php`.
- Controller `PeralatanController` membatasi read ke role Admin/Viewer dan semua mutasi ke role Admin. `KategoriController` membatasi read ke Admin/Viewer.
- BFF `canAccessEquipmentApi()` juga mengizinkan read bagi Admin/Viewer dan memblokir POST/PUT/PATCH/DELETE katalog selain Admin. BFF tetap defense-in-depth; Laravel permission/role check adalah enforcement backend.
- UI menyembunyikan aksi mutasi untuk Viewer, tetapi tidak dijadikan satu-satunya batas akses.
- `god` ditolak dari API oleh `reject.god`. Role existing `developer`/`operator` tidak mendapat permission katalog dari seeder.
- Status: konsisten pada source; assignment aktual di database belum diverifikasi karena seeder dan database tidak dijalankan.

## 3. Multitenancy flow

```text
Authenticated user (Sanctum)
  -> BFF session stores safe user roles + perangkat_daerah_id
  -> BFF adds tenant API token and bearer token
  -> ValidateTenantToken identifies API client
  -> PeralatanController scopes data by authenticated user's perangkat_daerah_id
  -> unique key (perangkat_daerah_id, kode)
```

- `X-Tenant-Token` mengidentifikasi API client; itu bukan organisasi data katalog.
- User tenant-bound tidak mengirim tenant identifier dari input bebas. Backend menolak `perangkat_daerah_id` pada request mereka dan mengambil organisasi dari user terautentikasi.
- Admin tenant-bound dibatasi ke perangkat daerahnya.
- Admin global (`admin` dengan `perangkat_daerah_id` null) dapat melihat seluruh tenant sesuai desain dan wajib memilih perangkat daerah valid saat create. BFF/frontend mengambil pilihan dari endpoint perangkat daerah yang sudah ada.
- Update tidak menerima `perangkat_daerah_id`, sehingga record tidak dapat dipindahkan lintas tenant. Update/delete mencari record lewat query tenant-scoped untuk non-global Admin.
- Kode memiliki validasi unique dan unique index database per `(perangkat_daerah_id, kode)`.
- Kategori adalah referensi global, tanpa `perangkat_daerah_id`; hanya kategori aktif dikirim ke dropdown.
- Risiko yang disengaja: Admin global mempunyai akses baca lintas tenant. Bila kebijakan bisnis berubah menjadi Admin tenant-only, model role/assignment perlu didesain ulang sebelum deployment.
- Status: alur tenant PASS berdasarkan source; isolasi data aktual NOT VERIFIED.

## 4. REST API dan BFF integration

| Method | Endpoint | Permission | BFF rule | Bentuk response |
|---|---|---|---|---|
| GET | `/api/kategori` | `equipments.view` | GET `/api/kategori` | `data.items`: kategori aktif `{id,nama}` |
| GET | `/api/peralatan?page=1&per_page=25` | `equipments.view` | GET `/api/peralatan` | `data.items`, `data.meta` pagination |
| POST | `/api/peralatan` | `equipments.create` | POST `/api/peralatan` | 201 dan item pada `data` |
| PUT/PATCH | `/api/peralatan/{id}` | `equipments.update` | PUT/PATCH ID route | 200 dan item pada `data` |
| DELETE | `/api/peralatan/{id}` | `equipments.delete` | DELETE ID route | 200 success/message |

- Route backend berada dalam middleware `tenant`, `auth:sanctum`, `reject.god`, lalu permission Spatie.
- Method/path cocok dengan allowlist pada `frontend/core/server/bff.js`.
- `api.js` mengirim JSON body untuk POST/PUT/PATCH; frontend mengirim `kategori_id`, boolean `is_active`, dan `perangkat_daerah_id` hanya ketika Admin global membuat record.
- BFF meneruskan query string `page`/`per_page`, Bearer token, tenant token, dan Content-Type JSON. CSRF diverifikasi lokal oleh BFF sebelum proxy; tidak ada akses database di browser.
- Response `PeralatanController` menyediakan `id`, `kode`, `nama`, kategori, `kategori_id`, `is_active`, perangkat daerah, dan timestamp. Response list punya `data.meta` (`current_page`, `last_page`, `per_page`, `total`).
- BFF menyaring pesan error sensitif dan meneruskan field validation error yang aman.
- Status: kecocokan kontrak PASS secara statis; endpoint/upstream/BFF runtime NOT VERIFIED.

## 5. CRUD flows (ditelusuri, tidak dieksekusi)

**Create**

Admin → form → `api(POST /api/peralatan)` → BFF origin/CSRF/role/allowlist → Bearer + tenant token → middleware Laravel → permission + controller role → validation/tenant resolution → `Peralatan::create()` → JSON 201.

Admin global mengirim `perangkat_daerah_id` yang dipilih; backend memvalidasi keberadaan. User tenant-bound tidak mengirim tenant id dan backend memakai tenant dari user.

**Read**

Admin/Viewer → page request → `GET /api/peralatan?page=…&per_page=…` → BFF → authenticated Laravel route → permission dan role check → tenant query → JSON `data.items`/`data.meta` → React mapping.

Kategori dibaca melalui `GET /api/kategori`; Frontend tidak memakai mock list sebagai data produksi.

**Update**

Admin → edit form berdasarkan item ID → `PUT /api/peralatan/{id}` → BFF gate/CSRF → tenant-scoped lookup → validation (`Rule::unique` ignore hanya ID record sendiri) → update langsung. Tidak ada field tenant di payload edit.

**Delete**

Admin → `window.confirm` → DELETE ID route → BFF role gate/CSRF → backend permission/role + tenant-scoped lookup → delete langsung → refresh list.

Tidak ditemukan dependency pada approval service, status pending approval, atau approval route di CRUD katalog.

## 6. Kategori integration

- Seeder `KategoriSeeder` mengisi kategori secara idempotent berdasarkan slug.
- `KategoriController` mengembalikan kategori aktif dengan `id` dan `nama`.
- Dropdown create/edit membaca API, bukan query database langsung.
- Controller peralatan memvalidasi `kategori_id` harus ada dan aktif; FK menegakkan relasi database.
- Kategori global, bukan tenant-specific, sesuai desain.
- Jika kategori gagal dimuat, Frontend menampilkan support-data error/retry; jika respons kosong, tombol aksi form dinonaktifkan dan kondisi ditampilkan.
- Seeder tidak dijalankan, jadi data kategori aktual NOT VERIFIED.

## 7. Error handling

- 401: Laravel/BFF mengembalikan auth error. API helper menginvalidasi session untuk protected request; login credential 401 tetap ditangani sebagai login gagal.
- 403: permission/role denial backend atau BFF role gate; Frontend menampilkan pesan akses.
- 404: resource tidak ada atau berada di tenant lain; UI menampilkan error.
- 422: Laravel validation errors (`errors` per field); Frontend menampilkan pesan field/general. Unique index collision yang terdeteksi khusus di controller dipetakan ke field `kode` 422.
- 429: API helper mengenali retry-after; login throttling tidak diubah.
- 5xx: backend exception handler mengembalikan pesan generik dan BFF menyaring detail sensitif.
- Session, field errors dan HTTP status runtime belum dicoba; status NOT VERIFIED.

## 8. Security review (static only)

- Broken access control: route permission, controller role check, BFF Admin-only mutation gate, dan UI gate tersusun sebagai beberapa lapisan.
- IDOR: non-global lookups dibatasi query `perangkat_daerah_id`; no cross-tenant ID resolution terlihat.
- Mass assignment / tenant tampering: body divalidasi, tenant ID prohibited untuk user tenant-bound, dan model hanya menerima validated fields.
- SQL injection: query dibangun dengan Eloquent/Validation Rule; tidak ada raw SQL atau interpolasi SQL pada catalog flow.
- XSS: values ditampilkan sebagai JSX text; tidak ditemukan penggunaan HTML injection pada halaman katalog.
- CSRF/origin: BFF memeriksa Origin/Referer dan `X-CSRF-Token` untuk non-GET. Upstream Laravel memakai bearer token, sehingga CSRF tidak perlu diteruskan.
- Token exposure: `TOKEN_TENANT` server-only; bearer disimpan pada server session map; API helper menggunakan cookie same-origin dan tidak menyimpan bearer.
- Device ID disimpan localStorage dan dikirim sebagai identitas device, bukan autentikasi rahasia; BFF memvalidasi UUID dan cocok dengan login body.
- Unique code: validation rule + composite database unique; race error dicatch khusus untuk index tenant/code dan dikembalikan 422.
- Production warning: session BFF berupa in-memory `Map` sehingga restart/replica berbeda dapat mengakhiri atau tidak berbagi session. Gunakan deployment topology yang sesuai atau session store persisten bila diperlukan.
- HTTPS warning: cookie Secure bergantung deteksi HTTPS dan `TRUST_PROXY`; pastikan production menggunakan HTTPS dan trusted proxy benar. Docker Compose default adalah development, bukan konfigurasi produksi.
- Admin global cross-tenant read adalah akses elevated yang disengaja.
- Tidak ada penetration testing, payload eksploitasi, atau runtime checks yang dijalankan.

## 9. Responsive source review

- `style.css` memakai breakpoint hingga 760px untuk single-column form dan tabel yang berubah menjadi layout baris berlabel; breakpoint tambahan 560px mengatur support notice.
- Desktop memakai tabel dengan kolom nomor, kode, nama, kategori, status, aksi; Admin global mendapat kolom perangkat daerah.
- Form menyesuaikan dari dua kolom ke satu kolom; tombol dan pagination memiliki style mobile.
- Loading spinner, empty state, API error/retry, validation field messages, success notice, dan confirm delete tersedia pada JSX.
- Ini adalah inspeksi JSX/CSS saja; ukuran layar dan tampilan aktual NOT VERIFIED karena browser testing dilarang.

## 10. Inkonsistensi dan perbaikan dokumentasi

- README root lama menggambarkan aplikasi SPPPAPD umum, berisi nama pribadi, data akun uji dan konfigurasi database yang tidak sesuai Compose; diganti tanpa menyalin password/token.
- `docs/README.md` belum mengindeks audit/handover akhir; diperbarui.
- `docs/12-full-stack-static-audit.md` disebut pada laporan terdahulu tetapi tidak ada di folder `docs`; dibuat pada finalisasi ini.
- `docs/01-project-analysis.md` menyebut Admin global dapat memilih tenant saat update; dikoreksi menjadi create-only karena backend melarang perubahan tenant saat update.
- README Backend/Frontend diselaraskan dengan environment dan endpoint aktual.
- Progress/changelog diperbarui agar tidak menyatakan runtime atau test lulus.
- Laporan Command04 sebelumnya menyebut ESLint lulus, tetapi pemeriksaan statis terakhir yang tercatat menemukan satu error dan satu unused disable warning pada `react-hooks/set-state-in-effect` di halaman peralatan. Command06 tidak menjalankan ulang lint dan source tidak diubah; status lint akhir adalah WARNING, belum bersih.

## 11. File dokumentasi yang diperbarui/dibuat pada Command06

- `README.md` — panduan root.
- `backend/README.md` — detail backend/unique race response.
- `frontend/README.md` — klarifikasi hasil lint dan scope verifikasi.
- `docs/README.md` — indeks dokumen 01–13.
- `docs/01-project-analysis.md` — koreksi aturan Admin global update.
- `docs/06-frontend-implementation-plan.md` — status lint yang akurat.
- `docs/07-api-contract.md` — duplicate race dikembalikan sebagai 422.
- `docs/09-implementation-progress.md`.
- `docs/10-change-log.md`.
- `docs/11-backend-static-audit.md` — rujukan status terbaru.
- `docs/12-full-stack-static-audit.md` — dokumen baru.
- `docs/13-project-handover.md` — dokumen baru.

## 12. Batas verifikasi

- Tidak ada PHPUnit, Pest, test otomatis/manual, browser check, build, migration, seeder, HTTP request, atau akses database pada Command06.
- Tidak ada perubahan source code atau konfigurasi aplikasi pada Command06; perubahan dibatasi pada dokumentasi.
- Runtime authentication, authorization, tenant isolation, API, CSRF, database, migration/seeder, dan tampilan masih NOT VERIFIED.
- ESLint terdahulu menemukan warning/error yang didokumentasikan di atas; tidak dijalankan ulang dan tidak diperbaiki pada finalisasi dokumentasi ini.
