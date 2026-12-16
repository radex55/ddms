# Legacy Cleanup and Migration Plan

## Overview
This document outlines the cleanup and migration strategy for removing SPPPPAPD legacy dependencies from the existing Aplikasi Katalog Peralatan Kantor project. All changes are based on source code analysis only; no runtime verification was performed.

## What Was Removed
- **perangkat_daerah_id** from `peralatan` model, migration, controller rules, form fields, API responses, and frontend forms.
- **perangkat_daerah_id** from `users` model, migration, and controller rules.
- **Role `god` and `operator`** from the role system; only `developer`, `admin`, and `viewer` remain.
- **Legacy permission modules**: view/create/update/delete perangkat daerah, users, permintaan, and related administrative functions.
- **PerangkatDaerahController**, **PermintaanController**, **UserController** API endpoints for legacy modules.
- **Filament Resources**: Users, Permintaans, PerangkatDaerahs modules removed from admin panel.
- **BFF route allowlist**: removed `/api/users`, `/api/permintaan`, `/api/perangkat-daerah` path rules.
- **Seeder**: `UserSeeder`, `PerangkatDaerahSeeder` removed from `DatabaseSeeder`; replaced by `ProvisionCatalogUsersSeeder`.
- **Backend routes**: removed legacy API groups for users, perangkat daerah, and permintaan.
- **Frontend modules**: dashboard, permintaan, pengguna, perangkatdaerah, profil pages and navigation removed.
- **BFF**: removed session cleanup/download functions, download filename logic, and associated timers.
- **Vite config**: plugin name changed from `spppapd-bff` to `catalog-bff`.
- **Titles and descriptions**: all references to `SPPPAPD` replaced with `Katalog Peralatan Kantor`.

## Migration Plan
Since runtime verification was prohibited, migration cannot be executed in this session. The following SQL/migration steps are recommended:

### 1. Database Migration (2026_12_17_000001_remove_organization_tenant_and_scope_api_clients.php) - Already created
- Drop `perangkat_daerah_id` foreign key and column from `peralatan` table.
- Drop unique index `peralatan_tenant_kode_unique` and replace with global unique on `kode`.
- Drop `perangkat_daerah_id` from `users` table.
- Add `purpose` column to `api_clients` table with default `frontend_bff`.
- Update `RolePermissionSeeder` to only manage 3 roles and 4 catalog permissions.

### 2. Seeder Updates
- Remove `PerangkatDaerahSeeder` and `UserSeeder` from `DatabaseSeeder`.
- Add `ProvisionCatalogUsersSeeder` to seed only `admin`, `viewer`, `developer` roles with environment-configured credentials.
- Update `RolePermissionSeeder` to only manage:
  - `equipments.view`, `equipments.create`, `equipments.update`, `equipments.delete` permissions.
  - Roles: `admin` (all 4 catalog), `developer` (`api.equipments.manage` only), `viewer` (`equipments.view` only).
  - Explicitly revoke legacy permissions from developer/operator roles.

### 3. Backend Code Changes (already implemented)
- `PeralatanController`: removed tenant query, `perangkat_daerah_id` rules, FK references, and format fields.
- `KategoriController`: simplified role checks to allow admin/viewer only.
- `AuthController`: token purpose validation, removed `god` check, renamed `tenantClient` scope.
- `User.php` model: removed `perangkat_daerah` relation, `permintaanDibuat`, `permintaanDitangani`, `riwayatStatus` relations.
- `ApiClient.php` model: added `purpose` field, updated `isValid()` to check purpose enum.
- `ApiClientPolicy.php`: changed from `god` to `developer` role checks.
- `AuthorizeEquipmentAccess.php` and `EnsureApiUserContext.php`: new middleware for purpose/role gating.
- `bootstrap/app.php`: replaced `reject.god` with `client.user` and `catalog.access` aliases; removed `permission` alias.
- `Routes/api.php`: removed legacy API groups; catalog routes use `catalog.access` middleware.

### 3. Frontend Code Changes (already implemented)
- `PeralatanPage.jsx`: removed `isGlobalAdmin`, `departments` state, `perangkat_daerah_id` form fields, department column from table, and global admin conditional rendering.
- `CatalogApp.jsx`: new minimal app shell with only equipment navigation and login role check for admin/viewer.
- `bff.js`: simplified route rules to only `/api/kategori` and `/api/peralatan`; removed download/cleanup logic; renamed cookies; simplified `safeUser`; simplified role allowlist.
- `routes.js`: simplified route resolution to only `equipment` and `login` pages.
- `ui.js`: simplified `roleLabel` to 3 roles; simplified `fieldLabel` to catalog fields.
- `Header.jsx`: changed breadcrumb title from `SPPPAPD` to `Katalog Peralatan`.
- `LoginPage.jsx`: changed title/branding from `SPPPAPD` to `Katalog Peralatan Kantor`.
- `vite.config.js`: plugin name change.
- `dev.js`/`prod.js`: title updates.

### 4. Documentation Updates (already implemented)
- All 14 docs updated to reflect new architecture.
- Root `README.md` rewritten.
- `backend/README.md` and `frontend/README.md` rewritten.
- `docs/README.md` updated with new doc 14 entry.

## What Must NOT Be Done (Verification Prohibitions)
- Do NOT run PHPUnit/Pest tests.
- Do NOT run migration `php artisan migrate`.
- Do NOT run seeder `php artisan db:seed`.
- Do NOT run npm lint or npm build.
- Do NOT execute HTTP API requests to verify behavior.
- Do NOT access the database.
- Do NOT claim production-readiness based on source-only review.

## Risks Remaining
- Session BFF stored in memory; restart/replica without shared store loses sessions.
- `X-Tenant-Token` still identifies API client but is no longer tied to `perangkat_daerah_id` scope.
- Admin global retains cross-tenant read access per original design; business policy must confirm this is acceptable.
- Legacy data in existing databases still contains `perangkat_daerah_id`; migration must handle data gracefully.
- ESLint warnings from prior changes remain undocumented; source not re-linted per instructions.

## File List
Created files (new):
- `backend/database/migrations/2026_12_17_000001_remove_organization_tenant_and_scope_api_clients.php`
- `backend/database/seeders/ProvisionCatalogUsersSeeder.php`
- `frontend/core/modules/commons/app/CatalogApp.jsx`
- `docs/14-legacy-cleanup-and-migration-plan.md`

Modified files (already edited in prior steps):
- `README.md`, `backend/README.md`, `frontend/README.md`, `docs/README.md`
- All source code files listed in earlier diffs.