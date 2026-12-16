<?php

namespace App\Filament\Resources\LoginThrottles;

use App\Filament\Resources\LoginThrottles\Pages\ListLoginThrottles;
use App\Models\LoginThrottle;
use BackedEnum;
use Filament\Actions\Action;
use Filament\Notifications\Notification;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class LoginThrottleResource extends Resource
{
    protected static ?string $model = LoginThrottle::class;

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedLockClosed;

    protected static ?string $navigationLabel = 'Login Throttles';

    protected static ?string $modelLabel = 'Login Throttle';

    protected static ?string $pluralModelLabel = 'Login Throttles';

    public static function canAccess(): bool
    {
        $user = auth()->user();

        return $user?->is_active === true
            && $user->hasRole('developer')
            && $user->getRoleNames()->count() === 1;
    }

    public static function canCreate(): bool
    {
        return false;
    }

    public static function canEdit($record): bool
    {
        return false;
    }

    public static function canDelete($record): bool
    {
        return false;
    }

    public static function form(Schema $schema): Schema
    {
        return $schema->components([]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('username_hash')
                    ->label('Identitas username (hash)')
                    ->formatStateUsing(fn (string $state): string => substr($state, 0, 12).'…')
                    ->copyable(),
                TextColumn::make('failed_attempts')->label('Percobaan gagal')->numeric()->sortable(),
                TextColumn::make('locked_until')
                    ->label('Status pembatasan')
                    ->badge()
                    ->state(fn (LoginThrottle $record): string => $record->locked_until?->isFuture() ? 'Terkunci' : ($record->locked_until ? 'Masa lock berakhir' : 'Tidak terkunci'))
                    ->color(fn (string $state): string => $state === 'Terkunci' ? 'danger' : 'gray'),
                TextColumn::make('locked_until')->label('Diblokir sampai')->dateTime('d M Y H:i')->placeholder('—')->sortable(),
                TextColumn::make('last_attempt_at')->label('Upaya terakhir')->dateTime('d M Y H:i')->placeholder('—')->sortable(),
                TextColumn::make('updated_at')->label('Diperbarui')->dateTime('d M Y H:i')->sortable(),
            ])
            ->recordActions([
                Action::make('resetThrottle')
                    ->label('Reset / buka blokir')
                    ->icon(Heroicon::OutlinedLockOpen)
                    ->color('warning')
                    ->requiresConfirmation()
                    ->modalHeading('Reset pembatasan login')
                    ->modalDescription('Penghitung kegagalan dan waktu blokir akan dihapus. Tindakan ini dicatat pada log aplikasi.')
                    ->visible(fn (LoginThrottle $record): bool => $record->failed_attempts > 0 || $record->locked_until !== null)
                    ->action(function (LoginThrottle $record): void {
                        $audit = DB::transaction(function () use ($record): array {
                            $locked = LoginThrottle::query()->lockForUpdate()->findOrFail($record->getKey());
                            $previous = [
                                'failed_attempts' => $locked->failed_attempts,
                                'locked_until' => $locked->locked_until?->toIso8601String(),
                            ];
                            $locked->failed_attempts = 0;
                            $locked->locked_until = null;
                            $locked->save();

                            return $previous;
                        });

                        Log::notice('Login throttle manually reset from backoffice.', [
                            'actor_id' => auth()->id(),
                            'throttle_id' => $record->getKey(),
                            'username_hash' => $record->username_hash,
                            'previous' => $audit,
                        ]);

                        Notification::make()->success()->title('Pembatasan login berhasil direset.')->send();
                    }),
            ])
            ->defaultSort('updated_at', 'desc');
    }

    public static function getEloquentQuery(): Builder
    {
        return parent::getEloquentQuery();
    }

    public static function getPages(): array
    {
        return ['index' => ListLoginThrottles::route('/')];
    }
}
