# 04 — Desain Database

## ERD target

```text
perangkat_daerah 1 ─── * peralatan * ─── 1 kategori
users.perangkat_daerah_id ─── perangkat_daerah.id
roles/permissions (Spatie) ─── model_has_roles / model_has_permissions
```

## Tabel existing yang dipertahankan

- `users`: termasuk nullable `perangkat_daerah_id`.
- `perangkat_daerah`: identitas organisasi yang menjadi tenant data katalog.
- Tabel role/permission Spatie tetap mengikuti migration dan guard existing. Tidak mengaktifkan fitur teams.

## Tabel baru

`kategori`: primary key konvensi Laravel, nama, slug unik, timestamps. Data kategori dimasukkan melalui seeder idempotent (`updateOrCreate` berdasarkan slug). Kategori adalah referensi global yang dipakai oleh semua tenant.

`peralatan`: primary key, `perangkat_daerah_id` (FK ke perangkat_daerah, restrict delete), `kategori_id` (FK ke kategori, restrict delete), `kode`, `nama`, `is_active` boolean, timestamps. Unique constraint gabungan (`perangkat_daerah_id`, `kode`) mencegah kode ganda dalam organisasi yang sama; index tenant dan kategori membantu query relasi.

Tidak menambah soft delete karena spesifikasi tidak memintanya dan belum ada konvensi katalog existing. Delete langsung hanya diizinkan bagi Admin.

## Validasi dan scope

Validasi `Rule::unique` dibatasi ke `perangkat_daerah_id`; saat update, ignore hanya ID peralatan yang sedang diubah. Query baca/mutasi tenant-scoped berdasarkan `perangkat_daerah_id` user. Admin global tanpa organisasi menggunakan tenant yang dipilih dan tidak menyimpan record tanpa tenant. Foreign key dan unique index menjadi lapisan konsistensi database tambahan.

Migration hanya menambah tabel baru; tidak mengubah atau menghapus data/tabel existing. Migration tidak dijalankan dalam pengerjaan ini.
