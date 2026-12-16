<?php

namespace App\Filament\Resources\LoginThrottles\Pages;

use App\Filament\Resources\LoginThrottles\LoginThrottleResource;
use Filament\Resources\Pages\ListRecords;

class ListLoginThrottles extends ListRecords
{
    protected static string $resource = LoginThrottleResource::class;

    protected ?string $subheading = 'Data ini mencatat pembatasan per username di login_throttles. Route /api/login juga memakai middleware Laravel throttle:10,1 melalui cache store aktif (default database pada .env.example; dapat diubah dengan CACHE_STORE). Hit counter middleware bukan record login_throttles dan tidak di-reset lewat aksi panel; aksi reset hanya menghapus failed_attempts/locked_until record per username.';
}
