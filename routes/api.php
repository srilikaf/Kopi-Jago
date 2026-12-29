<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ExpenseController;
use App\Http\Controllers\OutletController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SaleController;
use App\Http\Controllers\SaleHistoryController;
use App\Http\Controllers\SettingController;
use App\Http\Controllers\StaffController;
use App\Http\Controllers\StaffDashboardController;
use App\Http\Controllers\StockController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

Route::middleware('auth')->group(function () {
    // role middleware juga menolak akun yang sudah dinonaktifkan.
    Route::get('/me', [AuthController::class, 'me'])->middleware('role:admin,petugas');
    Route::post('/logout', [AuthController::class, 'logout']);

    // Kasir hanya untuk petugas.
    Route::middleware('role:petugas')->group(function () {
        Route::get('/my/dashboard', [StaffDashboardController::class, 'index']);
        Route::get('/pos/settings', [SettingController::class, 'pos']);
        Route::get('/pos/products', [SaleController::class, 'catalog']);
        Route::post('/sales', [SaleController::class, 'store']);
    });

    // Petugas hanya bisa melihat stok outletnya sendiri.
    Route::middleware('role:admin,petugas')->group(function () {
        Route::get('/expenses', [ExpenseController::class, 'index']);
        Route::post('/expenses', [ExpenseController::class, 'store']);
        Route::get('/expenses/export', [ExpenseController::class, 'export']);
        Route::get('/expenses/{expense}/proof', [ExpenseController::class, 'proof']);
        Route::get('/sales', [SaleHistoryController::class, 'index']);
        Route::get('/sales/export', [SaleHistoryController::class, 'export']); // harus sebelum {sale}
        Route::get('/sales/{sale}', [SaleHistoryController::class, 'show']);
        Route::get('/stocks', [StockController::class, 'index']);
        Route::get('/stocks/movements', [StockController::class, 'movements']);
    });

    Route::middleware('role:admin')->group(function () {
        Route::get('/settings', [SettingController::class, 'show']);
        Route::put('/settings', [SettingController::class, 'update']);
        Route::post('/settings/sign-out-staff', [SettingController::class, 'signOutStaff']);

        Route::get('/reports', [ReportController::class, 'index']);
        Route::get('/reports/export', [ReportController::class, 'export']);
        Route::get('/dashboard', [DashboardController::class, 'index']);
        Route::get('/dashboard/status', [DashboardController::class, 'status']);
        Route::get('/dashboard/export', [DashboardController::class, 'export']);

        Route::post('/expenses/{expense}/review', [ExpenseController::class, 'review']);
        Route::post('/sales/{sale}/cancel', [SaleHistoryController::class, 'cancel']);

        Route::post('/stocks/movements', [StockController::class, 'store']);
        Route::put('/stocks/minimum', [StockController::class, 'minimum']);

        Route::get('/outlets', [OutletController::class, 'index']);
        Route::post('/outlets', [OutletController::class, 'store']);
        Route::get('/outlets/{outlet}', [OutletController::class, 'show']);
        Route::put('/outlets/{outlet}', [OutletController::class, 'update']);

        Route::get('/staff', [StaffController::class, 'index']);
        Route::get('/staff/export', [StaffController::class, 'export']);
        Route::post('/staff', [StaffController::class, 'store']);
        Route::put('/staff/{staff}', [StaffController::class, 'update']);

        Route::get('/products', [ProductController::class, 'index']);
        Route::post('/products', [ProductController::class, 'store']);
        Route::put('/products/{product}', [ProductController::class, 'update']);

        Route::post('/categories', [CategoryController::class, 'store']);
        Route::put('/categories/{category}', [CategoryController::class, 'update']);
        Route::delete('/categories/{category}', [CategoryController::class, 'destroy']);
    });
});