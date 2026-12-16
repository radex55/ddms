# Panduan Kerja Proyek — Katalog Peralatan Kantor

## Tujuan

Panduan ini merangkum batasan yang berlaku untuk pekerjaan pada repository ini. Source of truth untuk perilaku aplikasi adalah implementasi di Backend/Frontend, migration, konfigurasi, dan dokumentasi yang dikaitkan ke source.

## Arsitektur yang harus dipertahankan

```text
Admin/Viewer -> React Frontend -> Node BFF -> Laravel REST API -> database
Developer -> Laravel REST API dan Filament /backoffice
```

- Jangan mengganti Laravel, React/Vite, BFF, atau Docker tanpa permintaan Owner.
- Admin/Viewer mengakses katalog melalui Frontend dan BFF.
- Developer tidak login Frontend; Developer memakai REST API sesuai permission dan `/backoffice` untuk API Client.
- `/backoffice` hanya untuk user aktif ber-role `developer`, ditegakkan oleh authorization Backend.
- Tenant token `X-Tenant-Token` mengidentifikasi API Client komunikasi, bukan user atau hak resource. Jangan jadikan identitas organisasi sebagai scope data katalog.
- Browser tidak boleh menyimpan bearer token Backend atau mengakses database.

## Role dan permission

Role aplikasi: `developer`, `admin`, `viewer`. Permission katalog: `equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete`; permission Developer API: `api.equipments.manage`. Backend harus mengotorisasi request walaupun Frontend menyembunyikan aksi.

## Batas fitur

Data utama adalah kategori dan peralatan. Kode peralatan unique global; nama/kategori required; `is_active` boolean. CRUD langsung, tanpa approval dan tanpa detail page khusus. API/BFF dan migration harus mencerminkan bentuk data ini.

## Perubahan dan dokumentasi

- Baca symbol serta pemakaian sebelum mengubah file.
- Pertahankan format API, session, CSRF, role context, dan API Client purpose.
- Jangan menghapus migration historis; perubahan schema dilakukan dengan migration baru setelah analisis data.
- Catat risiko source yang belum memenuhi kebijakan sebagai `NEEDS IMPLEMENTATION`; jangan klaim runtime tanpa verifikasi.
- Lindungi `.env`, token, application key, dan credential. Jangan salin ke dokumentasi.
- Ikuti batasan pada instruksi Owner, termasuk larangan testing, build, migration, seeder, HTTP request atau database access bila berlaku.

## Pemeriksaan source saat dokumen ini ditulis

Status: source ditinjau statis; runtime belum diverifikasi. Temuan konfigurasi build dan `.env.example` dicatat pada `docs/09-implementation-progress.md` dan `docs/12-full-stack-static-audit.md`. Panduan ini tidak mengubah atau menegaskan perilaku di luar source.