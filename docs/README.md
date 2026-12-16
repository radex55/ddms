# Dokumentasi — Aplikasi Katalog Peralatan Kantor

Dokumen berikut menjelaskan aplikasi berdasarkan source Backend Laravel, Frontend React/Vite, Node.js BFF, konfigurasi Docker, dan migration yang tersedia. Status yang disebut `SOURCE VERIFIED` hanya mengacu pada pemeriksaan source; bukan verifikasi runtime.

## Indeks

1. [Analisis proyek](01-project-analysis.md)
2. [Arsitektur yang ada](02-existing-architecture.md)
3. [Arsitektur sistem](03-target-architecture.md)
4. [Desain database](04-database-design.md)
5. [Backend aktual](05-backend-implementation-plan.md)
6. [Frontend dan integrasi](06-frontend-implementation-plan.md)
7. [Kontrak REST API](07-api-contract.md)
8. [Role, authorization, dan tenant komunikasi](08-authorization-and-multitenancy.md)
9. [Status implementasi](09-implementation-progress.md)
10. [Catatan perubahan](10-change-log.md)
11. [Audit statis Backend](11-backend-static-audit.md)
12. [Audit integrasi full-stack](12-full-stack-static-audit.md)
13. [Handover developer](13-project-handover.md)
14. [Kondisi migrasi dan cleanup database](14-legacy-cleanup-and-migration-plan.md)
15. [Panduan kerja proyek](intruksi-aplikasi.md)

Panduan utama: [README root](../README.md), [Backend README](../backend/README.md), [Frontend README](../frontend/README.md).

## Lingkup dokumentasi

Aplikasi memiliki role `developer`, `admin`, dan `viewer`; alur Admin/Viewer memakai Frontend → BFF → Backend REST API. Developer menggunakan REST API sesuai permission dan Filament `/backoffice` untuk mengelola API Client. `X-Tenant-Token` merupakan identitas client komunikasi, bukan tenant organisasi atau hak resource.

## Status verifikasi

Dokumentasi diselaraskan secara statis dengan source. Test, lint, build, browser, HTTP/API, migration, seeder, dan akses database tidak dilakukan; runtime dan data existing tetap `NOT VERIFIED`.