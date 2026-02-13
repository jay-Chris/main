<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\DashboardController;

// Main landing page (vite-powered SPA)
Route::get('/', function () {
    return view('welcome');
});

// Simple server-rendered dashboard (non-SPA) for quick admin view
Route::get('/dashboard', [DashboardController::class, 'index']);

// SPA fallback: return the same view for any non-API route so the client-side router can handle it
Route::get('/{any}', function () {
    return view('welcome');
})->where('any', '.*');
