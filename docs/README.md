# Dokumentasi Aplikasi Katalog Peralatan Kantor

Dokumen ini menjelaskan implementasi katalog peralatan sebagai modul baru pada aplikasi Laravel + React yang sudah ada. Source yang diperiksa saat awal pengerjaan adalah aplikasi SPPPAPD (pengelolaan permintaan), sehingga modul katalog harus ditambahkan tanpa mengganti framework atau menghapus alur permintaan.

Urutan baca:
1. [Analisis project](01-project-analysis.md)
2. [Arsitektur existing](02-existing-architecture.md)
3. [Arsitektur target](03-target-architecture.md)
4. [Desain database](04-database-design.md)
5. [Rencana backend](05-backend-implementation-plan.md)
6. [Integrasi frontend](06-frontend-implementation-plan.md)
7. [Kontrak API](07-api-contract.md)
8. [Authorization dan multitenancy](08-authorization-and-multitenancy.md)
9. [Progress implementasi](09-implementation-progress.md)
10. [Change log](10-change-log.md)
11. [Audit backend statis](11-backend-static-audit.md)
12. [Audit full-stack statis](12-full-stack-static-audit.md)
13. [Project handover](13-project-handover.md)
14. [Legacy cleanup and migration plan](14-legacy-cleanup-and-migration-plan.md)

README utama proyek berada di `../README.md`; panduan per layer ada pada `../backend/README.md` dan `../frontend/README.md`.

Instruksi master melarang pengujian. PDF spesifikasi juga meminta pengujian, namun pekerjaan ini mengikuti larangan pengujian. Perilaku runtime tidak diklaim terverifikasi.
