<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\KategoriController;
use App\Http\Controllers\Api\PeralatanController;
use App\Http\Controllers\Api\UserController;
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

    // User administration is restricted to Admin via the frontend BFF client.
    Route::middleware('users.manage')->group(function () {
        Route::get('/users', [UserController::class, 'index']);
        Route::post('/users', [UserController::class, 'store']);
        Route::put('/users/{user}', [UserController::class, 'update'])->whereNumber('user');
        Route::patch('/users/{user}', [UserController::class, 'update'])->whereNumber('user');
        Route::delete('/users/{user}', [UserController::class, 'destroy'])->whereNumber('user');
    });

    /*
    |--------------------------------------------------------------------------
    | Katalog Peralatan
    |--------------------------------------------------------------------------
    */

    Route::get('/kategori', [KategoriController::class, 'index'])
        ->middleware('catalog.access:view');

    Route::get('/kategori/{kategori}', [KategoriController::class, 'show'])
        ->whereNumber('kategori')
        ->middleware('catalog.access:view');

    Route::post('/kategori', [KategoriController::class, 'store'])
        ->middleware('catalog.access:create');

    Route::put('/kategori/{kategori}', [KategoriController::class, 'update'])
        ->whereNumber('kategori')
        ->middleware('catalog.access:update');

    Route::patch('/kategori/{kategori}', [KategoriController::class, 'update'])
        ->whereNumber('kategori')
        ->middleware('catalog.access:update');

    Route::delete('/kategori/{kategori}', [KategoriController::class, 'destroy'])
        ->whereNumber('kategori')
        ->middleware('catalog.access:delete');

    Route::get('/peralatan', [PeralatanController::class, 'index'])
        ->middleware('catalog.access:view');

    Route::get('/peralatan/{peralatan}', [PeralatanController::class, 'show'])
        ->whereNumber('peralatan')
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
