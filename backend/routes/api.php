<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\MotDePasseController;
use App\Http\Controllers\Auth\VerificationEmailController;
use App\Http\Controllers\Evenements\CoOrganisateurController;
use App\Http\Controllers\Evenements\EvenementController;
use App\Http\Controllers\Evenements\PagePubliqueController;
use App\Http\Controllers\Invitations\InvitationController;
use App\Http\Controllers\Invitations\ReponseInvitationController;
use App\Http\Controllers\Taches\TacheController;
use App\Models\Categorie;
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

// ----- Page publique d'un événement (EVT-08), sans compte -----
Route::get('/public/evenements/{jeton}', [PagePubliqueController::class, 'show'])->middleware('throttle:30,1');

// ----- Réponse à une invitation (INV-03), sans compte : le jeton du lien personnel suffit -----
Route::get('/invitations/{jeton}', [ReponseInvitationController::class, 'show'])->middleware('throttle:30,1');
Route::put('/invitations/{jeton}', [ReponseInvitationController::class, 'update'])->middleware('throttle:10,1');

// ----- Routes réservées aux utilisateurs connectés (jeton obligatoire) -----
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/moi', [AuthController::class, 'moi']);
    Route::post('/deconnexion', [AuthController::class, 'deconnexion']);

    // Catégories, pour la liste déroulante du formulaire d'événement
    Route::get('/categories', fn () => Categorie::orderBy('libelle')->get());

    // Événements (EVT) : apiResource crée index, store, show, update et destroy
    Route::apiResource('evenements', EvenementController::class)
        ->parameters(['evenements' => 'evenement']);
    Route::post('/evenements/{evenement}/publier', [EvenementController::class, 'publier']);
    Route::post('/evenements/{evenement}/annuler', [EvenementController::class, 'annuler']);

    // Co-organisateurs (EVT-07)
    Route::post('/evenements/{evenement}/co-organisateurs', [CoOrganisateurController::class, 'store']);
    Route::delete('/evenements/{evenement}/co-organisateurs/{utilisateur}', [CoOrganisateurController::class, 'destroy']);

    // Invitations, côté organisateur (INV-01, INV-08)
    Route::get('/evenements/{evenement}/invitations', [InvitationController::class, 'index']);
    Route::post('/evenements/{evenement}/invitations', [InvitationController::class, 'store']);
    Route::delete('/evenements/{evenement}/invitations/{invitation}', [InvitationController::class, 'destroy']);

    // Tâches (TAC-01 à TAC-05)
    Route::get('/modeles-taches', [TacheController::class, 'modeles']);
    Route::get('/evenements/{evenement}/taches', [TacheController::class, 'index']);
    Route::post('/evenements/{evenement}/taches', [TacheController::class, 'store']);
    Route::post('/evenements/{evenement}/taches/modele', [TacheController::class, 'depuisModele']);
    Route::put('/taches/{tache}', [TacheController::class, 'update']);
    Route::delete('/taches/{tache}', [TacheController::class, 'destroy']);
    Route::patch('/taches/{tache}/statut', [TacheController::class, 'changerStatut']);
    Route::post('/taches/{tache}/prendre', [TacheController::class, 'prendre']);
    Route::post('/taches/{tache}/liberer', [TacheController::class, 'liberer']);
});
