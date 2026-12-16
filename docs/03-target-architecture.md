# 03 — Arsitektur Target

## Prinsip

Tambahkan modul katalog pada Laravel, React, dan BFF existing. Pertahankan Sanctum, Spatie Permission, tenant middleware, throttle login, Livewire/Filament, Docker, dan workflow permintaan yang tidak terkait.

## Backend

```text
Browser
  -> same-origin /api/*
  -> Node BFF (session + CSRF + route allowlist)
  -> Nginx
  -> Laravel API (tenant + Sanctum + permission)
  -> PeralatanController / KategoriController
  -> Eloquent + MariaDB
```

Endpoint peralatan memakai `perangkat_daerah_id` sebagai tenant organisasi. User yang terikat ke organisasi hanya melihat dan mengubah data tenantnya. Admin global (role admin tanpa organisasi, sebagaimana akun admin existing) memilih tenant saat membuat data; saat edit tenant record tetap dan tidak dapat dipindahkan. Role admin yang terikat pada organisasi dibatasi ke organisasinya. Kategori disediakan seeder dan merupakan referensi bersama, bukan data rahasia per tenant.

Authorization katalog menggunakan permission Spatie: `equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete`. `admin` menerima semua; role baru `viewer` hanya menerima `equipments.view`. Permission dicek di Laravel, bukan hanya pada UI.

CRUD dilakukan langsung; tidak mengalihkan mutasi katalog ke approval service. Approval permintaan tetap tidak berubah.

## Frontend

Route `/peralatan` memuat halaman katalog React. Halaman mengambil daftar dan kategori lewat request HTTP ke BFF. Admin melihat aksi tambah/edit/hapus; Viewer melihat daftar saja. Untuk Admin global, form juga meminta tenant/perangkat daerah. UI menyediakan loading, empty, error/retry, validasi, konfirmasi hapus, dan notifikasi hasil. Semua mutasi tetap divalidasi serta diotorisasi backend.

## Kebijakan kegagalan

- API tidak terautentikasi: 401 sesuai middleware Laravel/BFF.
- Tidak punya permission: 403.
- Record ID tidak berada pada tenant pengguna: 404 melalui query tenant-scoped.
- Input invalid atau kode bentrok dalam tenant: 422.
- Tenant tidak tersedia untuk Admin global: validasi 422.
