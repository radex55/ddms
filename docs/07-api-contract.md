# 07 — Kontrak REST API

Semua route melalui middleware existing `tenant`, `auth:sanctum`, `reject.god`. Mutasi memakai permission Spatie dan session BFF mengirim bearer token Laravel. Response mengikuti envelope `ApiResponse`.

| Method | Path | Permission | Fungsi |
|---|---|---|---|
| GET | `/api/kategori` | `equipments.view` | Daftar kategori aktif |
| GET | `/api/peralatan?per_page=25&page=1` | `equipments.view` | Daftar paginated; tenant-bound user hanya organisasi sendiri, Admin global dapat melihat seluruh tenant |
| POST | `/api/peralatan` | `equipments.create` | Buat peralatan langsung |
| PUT/PATCH | `/api/peralatan/{id}` | `equipments.update` | Perbarui langsung |
| DELETE | `/api/peralatan/{id}` | `equipments.delete` | Hapus langsung |

## Bentuk umum

Berhasil:

```json
{"success":true,"message":"...","data":{"items":[],"meta":{"current_page":1,"last_page":1,"per_page":25,"total":0}}}
```

`GET /api/kategori` mengembalikan `data.items` berupa `{id, nama}` untuk kategori aktif. Setiap item peralatan mengandung `id`, `kode`, `nama`, `kategori` (`id`, `nama`), `kategori_id`, `is_active`, `perangkat_daerah` (`id`, `nama`), dan `perangkat_daerah_id`.

Validation error mengikuti envelope:

```json
{"success":false,"message":"...","errors":{"kode":["..."]}}
```


Create request:

```json
{"kode":"...","nama":"...","kategori_id":1,"is_active":true,"perangkat_daerah_id":1}
```

Update request:

```json
{"kode":"...","nama":"...","kategori_id":1,"is_active":true}
```

`perangkat_daerah_id` wajib saat create oleh Admin global tanpa organisasi; untuk user tenant-bound backend mengikat data ke organisasi user dan menolak tenant lain. Update tidak mengubah tenant. `kode`, `nama`, kategori, status harus valid. Kode unik dalam tenant; update boleh mempertahankan kode record sendiri. Unique-index collision saat dua request bersamaan juga dipetakan menjadi validation error `kode` HTTP 422.

## Status

- 200: daftar, kategori, update, delete.
- 201: create.
- 401: belum terautentikasi / token tenant gagal.
- 403: permission tidak cukup.
- 404: item tidak ada atau di luar tenant pengguna.
- 422: validasi gagal termasuk kode duplikat.

BFF hanya mengizinkan path dan method di tabel; request browser selalu same-origin.
