<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\KategoriController;
use App\Http\Controllers\Api\PeralatanController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Authentication
|--------------------------------------------------------------------------
*/

Route::middleware(['tenant', 'throttle:10,1'])->group(function () {
    Route::post('/login', [AuthController::class, 'login']);
});

/*
|--------------------------------------------------------------------------
| Authenticated API
|--------------------------------------------------------------------------
*/

Route::middleware([
    'tenant',
    'auth:sanctum',
    'client.user',
])->group(function () {

    // Authentication
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    /*
    |--------------------------------------------------------------------------
    | Katalog Peralatan
    |--------------------------------------------------------------------------
    */

    Route::get('/kategori', [KategoriController::class, 'index'])
        ->middleware('catalog.access:view');

    Route::get('/peralatan', [PeralatanController::class, 'index'])
        ->middleware('catalog.access:view');

    Route::post('/peralatan', [PeralatanController::class, 'store'])
        ->middleware('catalog.access:create');

    Route::put('/peralatan/{peralatan}', [PeralatanController::class, 'update'])
        ->whereNumber('peralatan')
        ->middleware('catalog.access:update');

    Route::patch('/peralatan/{peralatan}', [PeralatanController::class, 'update'])
        ->whereNumber('peralatan')
        ->middleware('catalog.access:update');

    Route::delete('/peralatan/{peralatan}', [PeralatanController::class, 'destroy'])
        ->whereNumber('peralatan')
        ->middleware('catalog.access:delete');

});
