# 07 — Kontrak REST API

## Headers dan authentication

- `X-Tenant-Token` wajib: mengidentifikasi API Client aktif dan purpose yang sesuai.
- Route protected membutuhkan `Authorization: Bearer <Sanctum token>`.
- Admin/Viewer mendapatkan token melalui API Client `frontend_bff`; alur browser memanggil Node BFF, bukan menerima token Backend.
- Developer memakai API Client `developer_api`, token ability `developer-api`, dan permission `api.equipments.manage`.
- Permintaan tanpa tenant/client token valid menghasilkan 401; endpoint protected tanpa autentikasi user menghasilkan 401; role/purpose/permission mismatch menghasilkan 403.

## Endpoint

| Method | Path | Permission/context | Request/response |
|---|---|---|---|
| POST | `/api/login` | `tenant`, `throttle:10,1`; purpose-role must match | Login data di bawah; response berisi Sanctum bearer token. BFF tidak meneruskannya ke browser. |
| POST | `/api/logout` | `tenant`, `auth:sanctum`, `client.user` | Revoke current token; success envelope. |
| GET | `/api/me` | `tenant`, `auth:sanctum`, `client.user` | Data dasar pengguna dan roles. |
| GET | `/api/kategori` | `catalog.access:view` | Kategori aktif: `data.items` dengan `id`, `nama`. |
| GET | `/api/peralatan?page=1&per_page=25` | `catalog.access:view` | Daftar dan metadata pagination dalam `data`. |
| POST | `/api/peralatan` | `catalog.access:create` | Buat item; response HTTP 201 dan data item. |
| PUT/PATCH | `/api/peralatan/{id}` | `catalog.access:update` | Update langsung; response item. |
| DELETE | `/api/peralatan/{id}` | `catalog.access:delete` | Hapus langsung; success/message. |

Tidak ada `GET /api/peralatan/{id}` pada source. UI mengedit dari item list.

## Login request

```json
{
  "username": "nama-akun",
  "password": "(rahasia, jangan masukkan ke dokumentasi)",
  "device_id": "UUID",
  "device_name": "opsional"
}
```

BFF mengirim `X-Device-ID` sama dengan `device_id`, memvalidasi CSRF, meneruskan request dan menyimpan token server-side. API login menerima Admin/Viewer hanya dengan purpose `frontend_bff`, dan Developer hanya dengan purpose `developer_api`.

## Create/update equipment

```json
{
  "kode": "ATK-001",
  "nama": "Kertas A4",
  "kategori_id": 1,
  "is_active": true
}
```

Create mewajibkan semua field. Update menerima partial fields. `kode` maksimal 50 karakter dan unique global; saat tidak berubah pada update, validasi meng-ignore record itu sendiri. `nama` maksimal 150 karakter. Kategori harus ada dan aktif. Field organisasi yang bukan bagian skema katalog ditolak (`prohibited`).

Response item memuat `id`, `kode`, `nama`, `kategori` (`id`, `nama`), `kategori_id`, `is_active`, `created_at`, dan `updated_at`.

## Success/error shape

```json
{
  "success": true,
  "message": "...",
  "data": {
    "items": [],
    "meta": {"current_page": 1, "last_page": 1, "per_page": 25, "total": 0}
  }
}
```

`meta` hanya disertakan pada list dan berada di dalam `data`. Validation error:

```json
{"success":false,"message":"...","errors":{"kode":["Kode peralatan sudah digunakan."]}}
```

## HTTP status source

- 200: list/category, update, delete, me/logout.
- 201: create peralatan.
- 401: missing/invalid API Client token, missing/invalid user authentication, invalid credentials.
- 403: client purpose/role/token ability/permission tidak sesuai, user nonaktif.
- 404: route atau item tidak ada.
- 422: input invalid termasuk kode duplikat dan update kosong.
- 429: route throttle/login lock.
- 500: exception generik API.

Status di atas dibaca dari source; respons runtime belum diuji.