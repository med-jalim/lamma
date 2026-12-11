<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\MotDePasseController;
use App\Http\Controllers\Auth\VerificationEmailController;
use Illuminate\Support\Facades\Route;

/*
  Routes de l'API. Toutes les adresses commencent par /api.
  throttle:5,1 = au plus 5 requêtes par minute (limitation des tentatives).
*/

// ----- Comptes (AUT) : routes publiques -----
Route::post('/inscription', [AuthController::class, 'inscription'])->middleware('throttle:10,1');
Route::post('/connexion', [AuthController::class, 'connexion'])->middleware('throttle:5,1');

Route::get('/email/verifier/{id}/{hash}', [VerificationEmailController::class, 'verifier'])
    ->name('verification.verify'); // nom utilisé par Laravel pour créer le lien de l'e-mail
Route::post('/email/renvoyer', [VerificationEmailController::class, 'renvoyer'])->middleware('throttle:3,1');

Route::post('/mot-de-passe/oublie', [MotDePasseController::class, 'oublie'])->middleware('throttle:3,1');
Route::post('/mot-de-passe/reinitialiser', [MotDePasseController::class, 'reinitialiser'])->middleware('throttle:5,1');

// ----- Routes réservées aux utilisateurs connectés (jeton obligatoire) -----
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/moi', [AuthController::class, 'moi']);
    Route::post('/deconnexion', [AuthController::class, 'deconnexion']);
});
