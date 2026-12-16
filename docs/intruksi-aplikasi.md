# MASTER PROMPT — REFACTOR & IMPLEMENTASI APLIKASI KATALOG PERALATAN KANTOR

## 1. IDENTITAS PROJECT

Nama Project: Aplikasi Katalog Peralatan Kantor  
Versi Spesifikasi: 16 Desember 2026

Lokasi Root Project:

`D:\Dokumen\CV Digital Digdaya Multi Solusi\Aplikasi Katalog Peralatan Kantor`

Struktur direktori existing:

- Backend: `D:\Dokumen\CV Digital Digdaya Multi Solusi\Aplikasi Katalog Peralatan Kantor\backend`
- Frontend: `D:\Dokumen\CV Digital Digdaya Multi Solusi\Aplikasi Katalog Peralatan Kantor\frontend`
- Docker: `D:\Dokumen\CV Digital Digdaya Multi Solusi\Aplikasi Katalog Peralatan Kantor\docker`
- Instruksi: `D:\Dokumen\CV Digital Digdaya Multi Solusi\Aplikasi Katalog Peralatan Kantor\instruksi-aplikasi`
- Dokumentasi baru: `D:\Dokumen\CV Digital Digdaya Multi Solusi\Aplikasi Katalog Peralatan Kantor\docs`

## 2. PERAN DAN TANGGUNG JAWAB

Bertindak sebagai Senior Software Architect, Senior Laravel Backend Developer, dan Frontend Developer.

Tugas utama adalah mengembangkan aplikasi katalog peralatan kantor berdasarkan dokumen spesifikasi tes programmer tanggal 16 Desember 2026.

**PENTING: PROJECT SUDAH ADA. JANGAN MEMBUAT ULANG APLIKASI DARI NOL.**

Seluruh pekerjaan harus berangkat dari hasil pemeriksaan source code yang sudah tersedia.

Prioritaskan:
1. Memahami arsitektur existing.
2. Memahami business logic existing.
3. Memahami hubungan Backend dan Frontend.
4. Mempertahankan fitur dan infrastruktur existing yang masih relevan.
5. Mengubah business logic yang tidak sesuai dengan spesifikasi baru.
6. Mengimplementasikan kebutuhan baru tanpa merusak fitur existing.

Jangan melakukan perubahan sebelum memahami dampaknya terhadap keseluruhan aplikasi.

---

# 3. ATURAN WAJIB

### A. Jangan membuat project baru

- Jangan menjalankan Laravel installer.
- Jangan membuat frontend baru.
- Jangan mengganti framework.
- Jangan mengganti struktur direktori utama.
- Jangan menghapus konfigurasi existing tanpa alasan teknis yang kuat.
- Jangan mengganti dependency hanya karena memiliki preferensi berbeda.
- Jangan melakukan rewrite keseluruhan aplikasi jika cukup dengan modifikasi modul tertentu.

Gunakan seluruh file dan konfigurasi existing.

### B. Pertahankan infrastruktur existing

Fitur berikut wajib tetap dipertahankan dan diintegrasikan dengan kebutuhan baru:

1. **Spatie Laravel Permission**
   - Tetap menggunakan Spatie Permission.
   - Role dan permission harus menjadi dasar pengaturan hak akses.
   - Jangan membuat sistem role dan permission alternatif.
   - Integrasikan role Admin dan Viewer ke mekanisme existing.

2. **REST API Multitenant**
   - Mekanisme multitenancy existing tetap berlaku.
   - Jangan menghilangkan tenant isolation.
   - Seluruh query dan operasi data harus mengikuti konteks tenant.
   - Jangan sampai pengguna tenant A dapat mengakses data tenant B.
   - Pertahankan mekanisme tenant resolution dan middleware existing.

3. **Login Throttling**
   - Pertahankan mekanisme pembatasan percobaan login.
   - Jangan menghilangkan rate limiter.
   - Jangan melemahkan konfigurasi keamanan autentikasi.

4. **Livewire**
   - Tetap menggunakan Livewire jika sudah digunakan dalam aplikasi.
   - Pertahankan pola komponen dan lifecycle existing.
   - Jangan mengganti Livewire dengan JavaScript framework lain tanpa alasan teknis yang benar-benar diperlukan.

5. **Docker**
   - Pertahankan konfigurasi Docker existing.
   - Jangan merusak service, network, volume, atau environment configuration.
   - Sesuaikan konfigurasi hanya jika memang dibutuhkan oleh implementasi.

### C. Fokus pengerjaan

Urutan pengerjaan wajib:

1. Analisis keseluruhan project.
2. Perancangan arsitektur Backend dan Frontend.
3. Dokumentasi tahapan implementasi.
4. Implementasi Backend.
5. Implementasi Frontend.
6. Dokumentasi README.

Backend harus diselesaikan terlebih dahulu sebelum integrasi Frontend.

### D. Tidak melakukan pengujian

Instruksi khusus:

**JANGAN MELAKUKAN PENGUJIAN.**

- Jangan menjalankan PHPUnit.
- Jangan menjalankan Pest.
- Jangan menjalankan Feature Test.
- Jangan menjalankan Unit Test.
- Jangan melakukan manual testing.
- Jangan menjalankan browser testing.
- Jangan menjalankan automated testing.
- Jangan membuat laporan hasil testing seolah-olah pengujian sudah dilakukan.

Fokus pada analisis, implementasi, pemeriksaan konsistensi kode secara statis, dan dokumentasi.

Jangan mengklaim fitur sudah teruji.

---

# 4. SUMBER SPESIFIKASI APLIKASI

Periksa seluruh dokumen yang tersedia di:

`D:\Dokumen\CV Digital Digdaya Multi Solusi\Aplikasi Katalog Peralatan Kantor\instruksi-aplikasi`

Perhatikan dokumen PDF spesifikasi tes programmer.

Dokumen spesifikasi tersebut menjadi acuan utama untuk kebutuhan bisnis aplikasi.

Jika ada perbedaan antara implementasi existing dan dokumen spesifikasi, lakukan penyesuaian berdasarkan spesifikasi baru dengan tetap mempertahankan infrastruktur teknis existing.

## Fitur yang harus diimplementasikan

### A. Autentikasi dan Role

Terdapat dua jenis pengguna:

**Admin**
- Dapat login.
- Dapat melihat daftar peralatan.
- Dapat menambahkan peralatan.
- Dapat mengubah peralatan.
- Dapat menghapus peralatan.

**Viewer**
- Dapat login.
- Hanya dapat melihat daftar peralatan.
- Tidak dapat menambahkan peralatan.
- Tidak dapat mengubah peralatan.
- Tidak dapat menghapus peralatan.

Ketentuan:
- Implementasikan menggunakan Spatie Permission.
- Backend wajib memvalidasi permission.
- Jangan hanya menyembunyikan tombol di frontend.
- Terapkan middleware, policy, gate, atau mekanisme authorization existing yang paling sesuai.
- Pastikan proteksi berlaku pada REST API maupun endpoint Livewire yang relevan.

### B. Manajemen Kategori

Data kategori harus disediakan melalui Seeder.

Ketentuan:
- Buat tabel kategori jika belum tersedia.
- Gunakan relasi kategori dengan peralatan.
- Seeder harus dapat dijalankan secara aman tanpa menghasilkan duplikasi data.
- Gunakan pendekatan idempotent seperti updateOrCreate atau firstOrCreate sesuai kebutuhan.
- Jangan membuat kategori secara hardcode di frontend.

### C. Manajemen Peralatan

Data peralatan memiliki atribut:

- ID.
- Kode peralatan.
- Nama peralatan.
- Kategori.
- Status aktif/nonaktif.
- Timestamp sesuai konvensi existing.

Ketentuan:
- Kode wajib diisi.
- Nama wajib diisi.
- Kategori wajib dipilih.
- Status mendukung aktif dan nonaktif.
- Kode harus unik dalam cakupan yang sesuai dengan desain multitenancy existing.
- Admin dapat melakukan CRUD.
- Viewer hanya dapat membaca.

Tidak perlu membuat halaman detail terpisah.

### D. Validasi Kode Unik

Perhatikan secara khusus logika validasi ketika membuat dan mengubah peralatan.

Saat membuat data:
- Kode yang sudah digunakan harus ditolak.

Saat mengubah data:
- Pengguna harus dapat menyimpan perubahan tanpa mengganti kode yang sudah dimiliki data tersebut.
- Kode tidak boleh dianggap duplikat dari record yang sedang diubah.
- Tetap tolak kode yang digunakan record lain.
- Validasi harus dilakukan di backend.

Gunakan Laravel Validation dan Rule::unique dengan mekanisme ignore yang tepat.

Perhatikan tenant scope agar validasi unik tidak bertentangan dengan desain multitenancy.

### E. REST API

Buat atau sesuaikan REST API existing.

Endpoint harus mengembalikan daftar peralatan dalam format JSON.

Ketentuan:
- Hanya pengguna terautentikasi yang dapat mengakses API.
- Pengguna yang belum login harus menerima HTTP 401 Unauthorized untuk permintaan API yang tidak terautentikasi.
- Gunakan autentikasi existing jika sudah tersedia.
- Jangan membuat mekanisme autentikasi baru jika tidak diperlukan.
- Pertahankan middleware multitenancy.
- Pertahankan struktur response API existing jika masih relevan.
- Jangan mengembalikan data tenant lain.
- Pastikan pagination dan relasi kategori ditangani secara tepat jika sesuai dengan standar API existing.

### F. Frontend

Halaman daftar peralatan wajib mendapatkan data melalui HTTP request ke REST API.

Frontend tidak boleh mengambil data daftar secara langsung dari database atau menggantikan kebutuhan REST API dengan query langsung.

Sediakan:
- Halaman daftar peralatan.
- Form tambah peralatan.
- Form edit peralatan.
- Tombol hapus dengan konfirmasi.
- Tampilan status aktif/nonaktif.
- Tampilan kategori.
- Loading state.
- Empty state.
- Error state.
- Pesan validasi.
- Pesan keberhasilan dan kegagalan proses.

Desain harus:
- Modern.
- Profesional.
- Responsif.
- Konsisten dengan desain existing.
- Nyaman digunakan di desktop dan mobile.

Jangan membuat halaman detail terpisah.

---

# 5. PERUBAHAN BUSINESS LOGIC: APPROVAL MENJADI CRUD LANGSUNG

Ini merupakan salah satu perubahan terpenting dalam project.

Pada business logic existing, kemungkinan terdapat mekanisme approval atau persetujuan sebelum perubahan data disimpan.

**Mekanisme approval tersebut tidak lagi menjadi bagian dari proses pengelolaan data peralatan.**

Sesuaikan business logic berdasarkan PDF spesifikasi terbaru.

Ketentuan baru:

- Admin memiliki kewenangan langsung untuk menambah peralatan.
- Admin memiliki kewenangan langsung untuk mengubah peralatan.
- Admin memiliki kewenangan langsung untuk menghapus peralatan.
- Perubahan yang dilakukan Admin diproses sesuai otorisasi backend tanpa menunggu approval.
- Viewer tetap hanya memiliki akses baca.
- Jangan membuat alur approval baru.
- Jangan membuat status pending approval untuk CRUD peralatan.
- Jangan mewajibkan approver untuk menyetujui perubahan data.
- Jangan merusak modul approval lain yang mungkin masih digunakan modul aplikasi berbeda.

Lakukan analisis dependency terlebih dahulu sebelum menghapus atau mengubah komponen approval.

Jika approval merupakan bagian dari arsitektur umum, pisahkan penggunaannya agar perubahan pada modul katalog tidak memengaruhi modul lain.

---

# 6. TAHAP 1 — ANALISIS PROJECT EXISTING

Sebelum melakukan coding, lakukan analisis menyeluruh.

Periksa direktori:

- backend
- frontend
- docker
- instruksi-aplikasi

Analisis minimal mencakup:

### Backend
- Versi Laravel.
- Versi PHP.
- Struktur folder.
- Routes web dan API.
- Controller.
- Model.
- Migration.
- Seeder.
- Middleware.
- Policy dan Gate.
- Service dan Repository jika tersedia.
- Form Request.
- Authentication.
- Authorization.
- Spatie Permission.
- Multitenancy.
- Livewire.
- Approval workflow.
- Database relationship.
- API response convention.
- Exception handling.

### Frontend
- Framework dan library.
- Struktur komponen.
- Routing.
- Layout.
- State management.
- API client.
- Authentication flow.
- Authorization UI.
- Styling.
- Responsive layout.
- Error handling.
- Integrasi dengan Backend.

### Docker dan Infrastruktur
- Dockerfile.
- Docker Compose.
- Network.
- Database service.
- Environment variable.
- Volume.
- Web server.
- Konfigurasi komunikasi BE dan FE.

### Analisis integrasi
Identifikasi:
- Bagaimana FE berkomunikasi dengan BE.
- Bagaimana autentikasi bekerja.
- Bagaimana token atau session dikelola.
- Bagaimana tenant diidentifikasi.
- Bagaimana middleware bekerja.
- Bagaimana permission diperiksa.
- Bagaimana error API diteruskan ke frontend.

Jangan mengasumsikan teknologi berdasarkan nama folder. Periksa file aktual.

---

# 7. TAHAP 2 — PERANCANGAN ARSITEKTUR

Setelah analisis selesai, buat konsep arsitektur aplikasi terlebih dahulu.

Pisahkan arsitektur menjadi dua bagian:

## A. Backend Architecture

Jelaskan:

1. Struktur aplikasi Laravel existing.
2. Authentication architecture.
3. Authorization menggunakan Spatie Permission.
4. Role Admin dan Viewer.
5. Tenant resolution dan tenant isolation.
6. Database design.
7. Relasi peralatan dan kategori.
8. REST API architecture.
9. Request validation.
10. Business logic CRUD.
11. Penghapusan approval dari proses katalog.
12. Livewire integration jika relevan.
13. Seeder architecture.
14. Error handling.
15. Security architecture.

Sertakan diagram arsitektur dan alur request.

## B. Frontend Architecture

Jelaskan:

1. Struktur frontend existing.
2. Halaman katalog.
3. Komponen daftar peralatan.
4. Komponen form.
5. API integration.
6. Authentication handling.
7. Permission-based UI.
8. Loading state.
9. Empty state.
10. Error state.
11. Notification.
12. Responsive layout.

Sertakan diagram komunikasi Frontend dan Backend.

## C. Database Architecture

Buat rancangan tabel dan relasi.

Minimal bahas:
- Users.
- Roles.
- Permissions.
- Categories.
- Equipments.

Sesuaikan dengan tabel existing.

Jangan membuat tabel baru jika fungsinya sudah tersedia.

Perhatikan:
- Primary key.
- Foreign key.
- Unique constraint.
- Tenant identifier.
- Index.
- Soft delete jika memang digunakan existing.

Jangan mengubah struktur tabel tenant existing secara sembarangan.

---

# 8. TAHAP 3 — DOKUMENTASI IMPLEMENTASI

Seluruh dokumentasi perencanaan dan tahapan pengerjaan harus disimpan di:

`D:\Dokumen\CV Digital Digdaya Multi Solusi\Aplikasi Katalog Peralatan Kantor\docs`

Buat struktur dokumentasi berikut:

docs/
├── README.md
├── 01-project-analysis.md
├── 02-existing-architecture.md
├── 03-target-architecture.md
├── 04-database-design.md
├── 05-backend-implementation-plan.md
├── 06-frontend-implementation-plan.md
├── 07-api-contract.md
├── 08-authorization-and-multitenancy.md
├── 09-implementation-progress.md
└── 10-change-log.md

Isi setiap dokumen:

**01-project-analysis.md**
- Kondisi project existing.
- Teknologi yang digunakan.
- Struktur direktori.
- Modul yang tersedia.
- Temuan penting.
- Potensi konflik.

**02-existing-architecture.md**
- Arsitektur existing.
- Hubungan BE dan FE.
- Authentication.
- Permission.
- Multitenancy.
- Approval workflow.
- Livewire.

**03-target-architecture.md**
- Arsitektur target.
- Backend.
- Frontend.
- API.
- Authentication.
- Authorization.
- Diagram komunikasi.

**04-database-design.md**
- ERD.
- Tabel.
- Kolom.
- Relasi.
- Index.
- Unique constraint.
- Tenant scope.

**05-backend-implementation-plan.md**
- Daftar file yang akan diubah.
- Daftar file yang akan dibuat.
- Urutan implementasi.
- Business logic yang perlu disesuaikan.
- Seeder.
- API.
- Authorization.

**06-frontend-implementation-plan.md**
- Daftar halaman.
- Daftar komponen.
- API integration.
- State handling.
- Responsive design.

**07-api-contract.md**
- Endpoint.
- HTTP method.
- Authentication.
- Permission.
- Request.
- Response.
- HTTP status code.
- Error format.

**08-authorization-and-multitenancy.md**
- Role Admin.
- Role Viewer.
- Permission matrix.
- Tenant isolation.
- Middleware.
- Security rules.

**09-implementation-progress.md**
- Daftar pekerjaan.
- Status implementasi.
- File yang telah diubah.
- Catatan pekerjaan.
- Pekerjaan yang belum selesai.

**10-change-log.md**
- Perubahan backend.
- Perubahan frontend.
- Perubahan database.
- Perubahan API.
- Perubahan konfigurasi.
- Alasan perubahan.

Dokumentasi harus berdasarkan hasil pemeriksaan source code aktual, bukan asumsi.

---

# 9. TAHAP 4 — IMPLEMENTASI BACKEND

Setelah analisis dan rancangan arsitektur tersedia, implementasikan Backend terlebih dahulu.

Prioritas:

### 1. Database dan Migration
- Sesuaikan migration existing.
- Tambahkan tabel kategori jika belum tersedia.
- Sesuaikan model peralatan.
- Tambahkan relasi kategori.
- Pertahankan tenant relationship.
- Tambahkan unique constraint yang sesuai.
- Jangan merusak data existing.

### 2. Model dan Relationship
- Equipment.
- Category.
- Relasi dengan tenant.
- Relasi dengan model existing lainnya jika diperlukan.

Gunakan konvensi dan pola existing.

### 3. Seeder
Buat atau sesuaikan seeder untuk:
- Kategori peralatan.
- Role Admin.
- Role Viewer.
- Permission katalog peralatan.
- Assignment permission ke role.

Gunakan Spatie Permission.

Pastikan:
- Seeder idempotent.
- Tidak menghasilkan duplikasi.
- Mengikuti konfigurasi guard existing.
- Mengikuti konteks multitenancy jika role atau permission memang bersifat tenant-specific.
- Tidak menghapus role dan permission lain yang masih digunakan modul berbeda.

### 4. Authorization
Buat permission yang diperlukan.

Contoh konsep:

- equipments.view
- equipments.create
- equipments.update
- equipments.delete

Admin memperoleh seluruh permission katalog.

Viewer hanya memperoleh permission melihat katalog.

Sesuaikan naming convention dengan project existing jika sudah tersedia.

### 5. Validation
Implementasikan backend validation.

Pastikan:
- Required fields.
- Category existence.
- Status validation.
- Unique equipment code.
- Unique validation saat update menggunakan ignore ID record sendiri.
- Tenant scope sesuai arsitektur existing.

### 6. Business Logic
Implementasikan CRUD langsung.

Pastikan tidak lagi bergantung pada approval workflow untuk perubahan data katalog.

Pisahkan business logic dari controller apabila project menggunakan Service Layer.

### 7. REST API
Implementasikan endpoint yang diperlukan.

Minimal:
- GET daftar peralatan.
- POST tambah peralatan.
- PUT/PATCH ubah peralatan.
- DELETE hapus peralatan.

Endpoint daftar wajib terautentikasi.

Seluruh endpoint mutasi wajib memiliki authorization Admin.

Pastikan Viewer tidak bisa melakukan mutasi dengan memanggil API secara langsung.

Pertahankan API versioning dan route convention existing jika tersedia.

### 8. Integrasi Livewire
Jika modul katalog existing menggunakan Livewire:
- Sesuaikan component.
- Pertahankan pola lifecycle.
- Pastikan authorization tetap dilakukan di backend.
- Jangan membuat jalur bypass permission.
- Pastikan proses CRUD tidak menggunakan approval.

Jangan menghapus Livewire dari aplikasi.

### 9. Backend selesai
Pastikan implementasi backend secara statis konsisten:
- Route.
- Controller.
- Model.
- Migration.
- Seeder.
- Validation.
- Authorization.
- API response.
- Tenant isolation.

Jangan menjalankan pengujian.

Setelah selesai, perbarui dokumentasi progress.

---

# 10. TAHAP 5 — IMPLEMENTASI FRONTEND

Setelah Backend selesai, lanjutkan Frontend.

Gunakan framework dan struktur existing.

Jangan mengganti teknologi frontend.

### Halaman utama katalog

Buat atau sesuaikan halaman daftar peralatan.

Data harus diambil melalui HTTP request ke endpoint REST API.

Tampilkan:
- Kode.
- Nama.
- Kategori.
- Status.
- Aksi.

Aksi hanya ditampilkan sesuai permission pengguna.

### Form tambah dan edit

Buat form dengan:
- Kode peralatan.
- Nama peralatan.
- Kategori.
- Status aktif/nonaktif.

Ketentuan:
- Data kategori diambil dari sumber backend.
- Validasi error ditampilkan dengan jelas.
- Error API ditangani dengan baik.
- Loading state tersedia.
- Form edit dapat menyimpan perubahan tanpa mengganti kode.

### Hapus data

- Tampilkan dialog konfirmasi.
- Jangan langsung menghapus data tanpa konfirmasi.
- Tampilkan hasil proses.
- Tangani kegagalan penghapusan.

### Tampilan

Gunakan desain profesional dan modern.

Prioritaskan:
- Konsistensi desain existing.
- Hierarki informasi yang jelas.
- Tabel yang mudah dibaca.
- Form yang mudah digunakan.
- Responsive desktop.
- Responsive mobile.
- Loading skeleton atau indikator loading.
- Empty state.
- Error state.
- Notification.

Jangan membuat fitur pencarian, filter, registrasi, lupa password, atau modul tambahan yang tidak diminta spesifikasi.

Setelah selesai, perbarui dokumentasi progress.

---

# 11. TAHAP 6 — README

Setelah implementasi Backend dan Frontend selesai, buat tiga README.

### A. Backend README

Lokasi:

`backend/README.md`

Isi:
- Deskripsi Backend.
- Teknologi.
- Arsitektur Backend.
- Struktur direktori penting.
- Persyaratan environment.
- Konfigurasi `.env`.
- Database configuration.
- Migration.
- Seeder.
- Spatie Permission.
- Authentication.
- REST API.
- API endpoint.
- Authorization.
- Multitenancy.
- Docker integration.
- Cara menjalankan Backend.
- Catatan konfigurasi.

### B. Frontend README

Lokasi:

`frontend/README.md`

Isi:
- Deskripsi Frontend.
- Teknologi.
- Arsitektur.
- Struktur direktori.
- Konfigurasi environment.
- Backend API configuration.
- Authentication.
- API integration.
- Permission handling.
- Cara menjalankan Frontend.
- Docker integration.
- Catatan konfigurasi.

### C. Root README

Lokasi:

`D:\Dokumen\CV Digital Digdaya Multi Solusi\Aplikasi Katalog Peralatan Kantor\README.md`

Isi:
- Nama aplikasi.
- Deskripsi aplikasi.
- Tujuan.
- Fitur.
- Arsitektur sistem.
- Diagram BE dan FE.
- Struktur direktori.
- Teknologi.
- Docker.
- Konfigurasi environment.
- Cara menjalankan keseluruhan aplikasi.
- Database setup.
- Seeder.
- Authentication.
- Role dan permission.
- Multitenancy.
- REST API.
- Dokumentasi tambahan.
- Referensi ke README Backend dan Frontend.

Pastikan instruksi README sesuai dengan konfigurasi aktual. Jangan menuliskan perintah atau environment variable yang tidak tersedia di project.

---

# 12. ATURAN KUALITAS IMPLEMENTASI

Selama pengerjaan:

1. Ikuti coding convention existing.
2. Hindari duplikasi logic.
3. Gunakan dependency yang sudah tersedia.
4. Jangan menambah dependency tanpa kebutuhan.
5. Jangan membuat abstraksi berlebihan.
6. Gunakan Laravel best practices sesuai versi Laravel existing.
7. Terapkan prinsip separation of concerns.
8. Validasi semua input di backend.
9. Authorization harus berlaku di backend.
10. Pastikan tenant isolation tetap berlaku.
11. Jangan expose data tenant lain.
12. Jangan menonaktifkan middleware keamanan.
13. Jangan menghapus fitur existing yang tidak terkait.
14. Jangan mengubah konfigurasi production secara sembarangan.
15. Jangan mengubah file `.env` pengguna tanpa kebutuhan yang jelas.
16. Jangan menghapus data database.
17. Jangan melakukan reset database.
18. Jangan menjalankan migration yang berpotensi menghilangkan data tanpa analisis dampak.

Jika ditemukan konflik antara kebutuhan baru dan arsitektur existing, pilih solusi yang paling aman dan jelaskan alasannya dalam dokumentasi.

---

# 13. URUTAN EKSEKUSI FINAL

Ikuti urutan berikut tanpa melompati tahapan:

**PHASE 1 — ANALYSIS**
- Periksa seluruh project.
- Baca instruksi dan PDF.
- Petakan arsitektur existing.
- Identifikasi approval workflow.
- Identifikasi dependency.
- Identifikasi file yang terdampak.

**PHASE 2 — ARCHITECTURE & DOCUMENTATION**
- Buat arsitektur Backend.
- Buat arsitektur Frontend.
- Buat database design.
- Buat API contract.
- Buat permission matrix.
- Buat implementation plan.
- Simpan seluruh dokumentasi di folder docs.

**PHASE 3 — BACKEND IMPLEMENTATION**
- Database.
- Migration.
- Model.
- Relationship.
- Seeder.
- Spatie Permission.
- Authorization.
- Validation.
- CRUD.
- REST API.
- Multitenancy.
- Livewire integration.
- Hilangkan approval dari alur CRUD katalog.

**PHASE 4 — FRONTEND IMPLEMENTATION**
- Halaman daftar.
- API integration.
- Form tambah.
- Form edit.
- Hapus.
- Loading state.
- Empty state.
- Error handling.
- Permission-based UI.
- Responsive design.

**PHASE 5 — DOCUMENTATION**
- Update seluruh dokumen progress.
- Buat Backend README.
- Buat Frontend README.
- Buat Root README.
- Update change log.

---

# 14. OUTPUT YANG DIHARAPKAN

Hasil akhir harus berupa:

1. Project existing yang telah disesuaikan.
2. Arsitektur Backend yang terdokumentasi.
3. Arsitektur Frontend yang terdokumentasi.
4. Database design dan ERD.
5. Dokumentasi API.
6. Dokumentasi permission dan multitenancy.
7. Seeder kategori, role, dan permission.
8. Backend CRUD tanpa approval.
9. REST API yang terautentikasi.
10. Frontend katalog yang menggunakan HTTP API.
11. README Backend.
12. README Frontend.
13. README Root.
14. Dokumentasi perubahan dan progress di folder docs.

**PENTING: JANGAN MEMBUAT APLIKASI DARI NOL. MODIFIKASI PROJECT EXISTING. JANGAN MELAKUKAN PENGUJIAN.**

Mulai dengan membaca seluruh struktur project dan dokumen instruksi. Analisis terlebih dahulu sebelum mengubah kode.

Jangan berhenti setelah membuat dokumen perencanaan. Setelah analisis dan dokumentasi arsitektur selesai, lanjutkan implementasi Backend, kemudian Frontend, dan terakhir README.

Jika menemukan bagian yang belum jelas, periksa implementasi existing terlebih dahulu dan ambil keputusan teknis yang paling sesuai tanpa mengarang kondisi project.