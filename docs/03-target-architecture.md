# 03 — Arsitektur Sistem Katalog

Arsitektur berikut mencerminkan implementasi source saat ini.

## Jalur Admin dan Viewer

```text
Admin / Viewer
  -> Browser React/Vite
  -> Node.js BFF same-origin
     - HttpOnly session cookie
     - CSRF dan origin checks
     - role + path/method allowlist
     - token Backend server-side
  -> Laravel REST API
     - X-Tenant-Token: identitas API Client frontend_bff
     - Sanctum bearer: identitas pengguna
     - Spatie permission + pemeriksaan role
  -> Eloquent -> MariaDB
```

Admin melakukan CRUD melalui Frontend/BFF. Viewer hanya melakukan GET melalui Frontend/BFF.

## Jalur Developer

```text
Developer
  -> Laravel REST API (API Client purpose developer_api)
     - X-Tenant-Token mengidentifikasi API Client
     - Sanctum bearer dengan ability developer-api mengidentifikasi sesi pengguna API
     - permission api.equipments.manage mengotorisasi katalog API
  -> Eloquent -> MariaDB

Developer -> Filament /backoffice -> pengelolaan API Client
```

Frontend tidak mengizinkan Developer. Backend tetap harus memvalidasi user, API Client purpose/token, Sanctum ability, dan permission; keberadaan `X-Tenant-Token` saja tidak membuka akses data.

## Role dan permission

- Developer: akses REST API dengan `api.equipments.manage` hanya pada client `developer_api`; akses `/backoffice` sebagai user aktif. Bukan Admin dan bukan user Frontend.
- Admin: `equipments.view/create/update/delete`, hanya Frontend melalui BFF; tidak boleh `/backoffice`.
- Viewer: `equipments.view`, hanya Frontend melalui BFF; tidak boleh `/backoffice`.

Panel Filament ditegakkan oleh `User::canAccessPanel()`, bukan hanya visibilitas menu. API Client Resource juga memeriksa Developer.

## Tenant komunikasi FEBE

`X-Tenant-Token` tetap digunakan sebagai mekanisme identitas client komunikasi. Middleware `ValidateTenantToken` mencari hash token pada tabel API Client, memeriksa status, expiry dan purpose, lalu mengikat API Client ke request. Identitas API Client berbeda dari identitas pengguna Sanctum dan permission resource. Tidak ada tenant organisasi pada data katalog.

## Data katalog

`kategori` menyimpan nama, slug unik, status aktif. `peralatan` menyimpan kode unik global, nama, kategori, dan status aktif. FK kategori tetap. CRUD dilakukan langsung dan tidak memiliki approval. Kategori aktif diambil dari endpoint API; Frontend tidak mengakses database.