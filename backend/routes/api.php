<?php

use App\Http\Controllers\Admin\CompteController as AdminCompteController;
use App\Http\Controllers\Admin\JournalController;
use App\Http\Controllers\Admin\SignalementController as AdminSignalementController;
use App\Http\Controllers\Admin\StatistiquesController;
use App\Http\Controllers\Album\MediaController;
use App\Http\Controllers\Album\SignalementController;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Auth\MotDePasseController;
use App\Http\Controllers\Auth\ProfilController;
use App\Http\Controllers\Auth\VerificationEmailController;
use App\Http\Controllers\Budget\BudgetController;
use App\Http\Controllers\Budget\DepenseController;
use App\Http\Controllers\Budget\RemboursementController;
use App\Http\Controllers\Echanges\CommentaireController;
use App\Http\Controllers\Evenements\ApercuController;
use App\Http\Controllers\Evenements\CalendrierController;
use App\Http\Controllers\Evenements\CoOrganisateurController;
use App\Http\Controllers\Evenements\CouvertureController;
use App\Http\Controllers\Evenements\DuplicationController;
use App\Http\Controllers\Evenements\EvenementController;
use App\Http\Controllers\Evenements\PagePubliqueController;
use App\Http\Controllers\Groupes\GroupeController;
use App\Http\Controllers\Groupes\MembreController;
use App\Http\Controllers\Invitations\InvitationController;
use App\Http\Controllers\Invitations\ParticipationController;
use App\Http\Controllers\Invitations\ReponseInvitationController;
use App\Http\Controllers\Notifications\DesinscriptionController;
use App\Http\Controllers\Notifications\NotificationController;
use App\Http\Controllers\Notifications\PreferenceController;
use App\Http\Controllers\Sondages\SondageController;
use App\Http\Controllers\TableauDeBordController;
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
Route::get('/public/evenements/{jeton}/ics', [CalendrierController::class, 'pourLienPublic'])->middleware('throttle:30,1');

// ----- Réponse à une invitation (INV-03), sans compte : le jeton du lien personnel suffit -----
Route::get('/invitations/{jeton}', [ReponseInvitationController::class, 'show'])->middleware('throttle:30,1');
// 30 par minute : la page enregistre à chaque changement (réponse, accompagnants, régime)
Route::put('/invitations/{jeton}', [ReponseInvitationController::class, 'update'])->middleware('throttle:30,1');
Route::get('/invitations/{jeton}/ics', [CalendrierController::class, 'pourInvite'])->middleware('throttle:30,1');

// ----- Routes réservées aux utilisateurs connectés (jeton obligatoire) -----
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/moi', [AuthController::class, 'moi']);
    Route::post('/deconnexion', [AuthController::class, 'deconnexion']);

    // Profil (AUT-05, AUT-07, AUT-08)
    Route::put('/profil', [ProfilController::class, 'update']);
    Route::post('/profil/photo', [ProfilController::class, 'changerPhoto']);
    Route::delete('/profil/photo', [ProfilController::class, 'retirerPhoto']);
    Route::get('/profil/export', [ProfilController::class, 'exporter'])->middleware('throttle:5,1');
    Route::delete('/profil', [ProfilController::class, 'supprimer'])->middleware('throttle:5,1');

    // Catégories, pour la liste déroulante du formulaire d'événement
    // Tableau de bord (DSH-01, DSH-03) et son calendrier (DSH-02)
    Route::get('/tableau-de-bord', [TableauDeBordController::class, 'index'])->name('tableau-de-bord');
    Route::get('/calendrier', [TableauDeBordController::class, 'calendrier']);

    Route::get('/categories', fn () => Categorie::orderBy('libelle')->get());

    // Événements (EVT) : apiResource crée index, store, show, update et destroy
    Route::apiResource('evenements', EvenementController::class)
        ->parameters(['evenements' => 'evenement']);
    Route::get('/evenements/{evenement}/apercu', ApercuController::class); // le résumé de chaque section
    Route::post('/evenements/{evenement}/publier', [EvenementController::class, 'publier']);
    Route::post('/evenements/{evenement}/annuler', [EvenementController::class, 'annuler']);
    Route::get('/evenements/{evenement}/ics', [CalendrierController::class, 'pourMoi']); // EVT-11
    Route::post('/evenements/{evenement}/dupliquer', [DuplicationController::class, 'store']); // EVT-10
    Route::post('/evenements/{evenement}/couverture', [CouvertureController::class, 'store']); // EVT-01
    Route::delete('/evenements/{evenement}/couverture', [CouvertureController::class, 'destroy']);

    // Co-organisateurs (EVT-07)
    Route::post('/evenements/{evenement}/co-organisateurs', [CoOrganisateurController::class, 'store']);
    Route::delete('/evenements/{evenement}/co-organisateurs/{utilisateur}', [CoOrganisateurController::class, 'destroy']);

    // Invitations, côté organisateur (INV-01, INV-08)
    Route::get('/evenements/{evenement}/invitations', [InvitationController::class, 'index']);
    Route::post('/evenements/{evenement}/invitations', [InvitationController::class, 'store']);
    Route::delete('/evenements/{evenement}/invitations/{invitation}', [InvitationController::class, 'destroy']);
    Route::post('/evenements/{evenement}/invitations/{invitation}/relancer', [InvitationController::class, 'relancer'])->middleware('throttle:30,1'); // INV-06
    Route::post('/evenements/{evenement}/invitations/groupe', [InvitationController::class, 'inviterGroupe']); // GRP-03

    // EVT-02 : un membre du groupe participe à un événement réservé à son groupe
    Route::post('/evenements/{evenement}/participer', [ParticipationController::class, 'store']);

    // Administration (ADM-01 à ADM-04) : réservée au rôle « admin » (middleware EstAdmin)
    Route::prefix('admin')->middleware('admin')->group(function () {
        Route::get('/statistiques', StatistiquesController::class);
        Route::get('/comptes', [AdminCompteController::class, 'index']);
        Route::post('/comptes/{utilisateur}/suspendre', [AdminCompteController::class, 'suspendre']);
        Route::post('/comptes/{utilisateur}/reactiver', [AdminCompteController::class, 'reactiver']);
        Route::delete('/comptes/{utilisateur}', [AdminCompteController::class, 'destroy']);
        Route::get('/signalements', [AdminSignalementController::class, 'index']);
        Route::post('/signalements/{signalement}/traiter', [AdminSignalementController::class, 'traiter']);
        Route::get('/journal', JournalController::class);
    });

    // Notifications (NOT-01) et préférences (AUT-06)
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/non-lues', [NotificationController::class, 'nombreNonLues']);
    Route::post('/notifications/tout-lire', [NotificationController::class, 'toutLire']);
    Route::post('/notifications/{notification}/lue', [NotificationController::class, 'lire']);
    Route::get('/preferences-notifications', [PreferenceController::class, 'index']);
    Route::put('/preferences-notifications/{type:code}', [PreferenceController::class, 'update']);

    // Échanges (COM-01 à COM-03) : ?media_id=12 pour les commentaires d'une photo de l'album
    Route::get('/evenements/{evenement}/commentaires', [CommentaireController::class, 'index']);
    Route::post('/evenements/{evenement}/commentaires', [CommentaireController::class, 'store'])->middleware('throttle:20,1');
    Route::post('/commentaires/{commentaire}/epingler', [CommentaireController::class, 'epingler']);
    Route::delete('/commentaires/{commentaire}', [CommentaireController::class, 'destroy']);
    Route::post('/commentaires/{commentaire}/signaler', [CommentaireController::class, 'signaler'])->middleware('throttle:10,1');

    // Album (MED-01 à MED-06) : envoi direct vers R2 en trois temps (préparer, envoyer, confirmer)
    Route::get('/evenements/{evenement}/medias', [MediaController::class, 'index']);
    Route::post('/evenements/{evenement}/medias/preparer', [MediaController::class, 'preparer'])->middleware('throttle:30,1');
    Route::post('/evenements/{evenement}/medias', [MediaController::class, 'store'])->middleware('throttle:30,1');
    Route::get('/evenements/{evenement}/medias/zip', [MediaController::class, 'zip'])->middleware('throttle:5,1');
    Route::post('/medias/{media}/aimer', [MediaController::class, 'aimer']);
    Route::get('/medias/{media}/telecharger', [MediaController::class, 'telecharger']);
    Route::delete('/medias/{media}', [MediaController::class, 'destroy']);
    Route::post('/medias/{media}/signaler', [SignalementController::class, 'media'])->middleware('throttle:10,1');
    Route::post('/evenements/{evenement}/signaler', [SignalementController::class, 'evenement'])->middleware('throttle:10,1');

    // Sondages (SON-01 à SON-03)
    Route::get('/evenements/{evenement}/sondages', [SondageController::class, 'index']);
    Route::post('/evenements/{evenement}/sondages', [SondageController::class, 'store'])->middleware('throttle:20,1');
    Route::put('/sondages/{sondage}/vote', [SondageController::class, 'voter'])->middleware('throttle:60,1');
    Route::post('/sondages/{sondage}/cloturer', [SondageController::class, 'cloturer']);
    Route::post('/sondages/{sondage}/appliquer', [SondageController::class, 'appliquer']);
    Route::delete('/sondages/{sondage}', [SondageController::class, 'destroy']);

    // Budget partagé (BUD-01 à BUD-06)
    Route::get('/evenements/{evenement}/budget', [BudgetController::class, 'show']);
    Route::put('/evenements/{evenement}/budget', [BudgetController::class, 'prevision']);
    Route::get('/evenements/{evenement}/budget/export', [BudgetController::class, 'exporter'])->middleware('throttle:10,1');
    Route::post('/evenements/{evenement}/depenses', [DepenseController::class, 'store']);
    Route::put('/depenses/{depense}', [DepenseController::class, 'update']);
    Route::delete('/depenses/{depense}', [DepenseController::class, 'destroy']);
    Route::post('/evenements/{evenement}/remboursements', [RemboursementController::class, 'store']);
    Route::delete('/remboursements/{remboursement}', [RemboursementController::class, 'destroy']);

    // Groupes de proches (GRP-01 à GRP-04)
    Route::get('/groupes/rejoindre/{jeton}', [MembreController::class, 'apercu']);
    Route::post('/groupes/rejoindre/{jeton}', [MembreController::class, 'rejoindre'])->middleware('throttle:10,1');
    Route::apiResource('groupes', GroupeController::class)->parameters(['groupes' => 'groupe']);
    Route::post('/groupes/{groupe}/image', [GroupeController::class, 'changerImage']);
    Route::delete('/groupes/{groupe}/image', [GroupeController::class, 'retirerImage']);
    Route::post('/groupes/{groupe}/lien', [GroupeController::class, 'nouveauLien']);
    Route::post('/groupes/{groupe}/membres', [MembreController::class, 'store'])->middleware('throttle:20,1');
    Route::patch('/groupes/{groupe}/membres/{utilisateur}', [MembreController::class, 'changerRole']);
    Route::delete('/groupes/{groupe}/membres/{utilisateur}', [MembreController::class, 'destroy']);
    Route::post('/groupes/{groupe}/quitter', [MembreController::class, 'quitter']);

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

// NOT-03 : désinscription en un clic depuis un e-mail (sans connexion : le lien signé suffit)
Route::match(['get', 'post'], '/desinscription/{utilisateur}/{code}', DesinscriptionController::class)
    ->name('desinscription')
    ->middleware(['signed', 'throttle:20,1']);
