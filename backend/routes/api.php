<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\ImportController;
use Illuminate\Support\Facades\Http;
use App\Services\ShopifyGraphQLService;

Route::post('/imports/upload', [ImportController::class, 'upload']);
Route::get('/imports', [ImportController::class, 'index']);