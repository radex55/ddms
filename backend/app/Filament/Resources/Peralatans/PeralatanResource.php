<?php

namespace App\Filament\Resources\Peralatans;

use App\Filament\Resources\Peralatans\Pages\CreatePeralatan;
use App\Filament\Resources\Peralatans\Pages\EditPeralatan;
use App\Filament\Resources\Peralatans\Pages\ListPeralatans;
use App\Models\Peralatan;
use BackedEnum;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\IconColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\TernaryFilter;
use Filament\Tables\Table;

class PeralatanResource extends Resource
{
    protected static ?string $model = Peralatan::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedRectangleStack;

    protected static ?string $navigationLabel = 'Peralatan';

    protected static ?string $modelLabel = 'Peralatan';

    protected static ?string $pluralModelLabel = 'Peralatan';

    public static function canAccess(): bool
    {
        $user = auth()->user();

        return $user?->is_active === true
            && $user->hasRole('developer')
            && $user->getRoleNames()->count() === 1;
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Select::make('kategori_id')
                ->label('Kategori')
                ->relationship('kategori', 'nama')
                ->searchable()
                ->preload()
                ->required(),
            TextInput::make('kode')->label('Kode peralatan')->required()->maxLength(50)->unique(ignoreRecord: true),
            TextInput::make('nama')->label('Nama peralatan')->required()->maxLength(150),
            Toggle::make('is_active')->label('Aktif')->default(true)->required(),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('kode')->label('Kode')->searchable()->sortable(),
                TextColumn::make('nama')->label('Nama')->searchable()->sortable(),
                TextColumn::make('kategori.nama')->label('Kategori')->searchable()->sortable(),
                IconColumn::make('is_active')->label('Status')->boolean(),
                TextColumn::make('updated_at')->label('Diperbarui')->dateTime('d M Y H:i')->sortable(),
            ])
            ->filters([
                TernaryFilter::make('is_active')->label('Status')->trueLabel('Aktif')->falseLabel('Nonaktif')->native(false),
            ])
            ->recordActions([
                \Filament\Actions\EditAction::make(),
                \Filament\Actions\DeleteAction::make(),
            ])
            ->defaultSort('nama');
    }

    public static function getPages(): array
    {
        return [
            'index' => ListPeralatans::route('/'),
            'create' => CreatePeralatan::route('/create'),
            'edit' => EditPeralatan::route('/{record}/edit'),
        ];
    }
}
