<?php

namespace App\Filament\Resources\Peralatans\Pages;

use App\Filament\Resources\Peralatans\PeralatanResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListPeralatans extends ListRecords
{
    protected static string $resource = PeralatanResource::class;

    protected function getHeaderActions(): array
    {
        return [CreateAction::make()];
    }
}
