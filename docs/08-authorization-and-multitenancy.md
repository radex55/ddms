# 08 — Authorization dan Multitenancy

## Matriks permission

| Role | Lihat kategori/daftar | Tambah | Ubah | Hapus |
|---|---:|---:|---:|---:|
| `admin` | `equipments.view` | `equipments.create` | `equipments.update` | `equipments.delete` |
| `viewer` | `equipments.view` | Tidak | Tidak | Tidak |
| role existing lain | Tidak diberikan permission katalog | Tidak | Tidak | Tidak |
| `god` | Ditolak sebelum permission catalog oleh middleware `reject.god` | — | — | — |

RolePermissionSeeder memakai guard `web` dan `firstOrCreate`. Grant role existing ditambahkan secara additive; revoke pada Developer/Operator dibatasi pada empat permission `equipments.*`, sehingga permission modul lain tidak disentuh. Role Viewer diset hanya ke `equipments.view`. KategoriController/PeralatanController juga menolak role selain Admin/Viewer pada baca dan non-Admin pada mutasi, sehingga grant langsung permission tidak membuat Viewer dapat menulis.

## Tenant isolation

Untuk katalog, tenant data adalah `perangkat_daerah_id`, karena ini adalah foreign key organisasi yang benar-benar dimiliki user dan dipakai model permintaan existing. Header `X-Tenant-Token` tetap diwajibkan oleh middleware existing, tetapi berfungsi mengidentifikasi API client, bukan menggantikan scope organisasi.

- User yang terikat ke perangkat daerah hanya dapat membaca/mengubah/hapus record dengan `perangkat_daerah_id` sama.
- Create user tenant-bound mengabaikan/menolak tenant ID yang berbeda dan memakai organisasi user.
- Admin global (role admin tanpa perangkat daerah, sesuai seed existing) dapat memilih tenant dari daftar perangkat daerah saat create; saat update tenant record tidak dapat dipindahkan.
- Admin tenant-bound dibatasi seperti user lain.
- Record yang tidak berada di tenant user tidak ditemukan oleh query scoped.
- Kode peralatan unik per tenant, diperkuat unique constraint komposit.
- Kategori bersifat referensi global, seeded, bukan data per tenant.

Login throttling, `tenant`, Sanctum, BFF session/CSRF, token tenant, dan `reject.god` tidak dihapus atau dilemahkan.
