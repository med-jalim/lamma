<?php

namespace App\Http\Controllers\Evenements;

use App\Http\Controllers\Controller;
use App\Http\Requests\Evenements\AnnulationRequest;
use App\Http\Requests\Evenements\EvenementRequest;
use App\Http\Resources\EvenementResource;
use App\Models\Evenement;
use App\Notifications\EvenementAnnule;
use App\Notifications\EvenementModifie;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/*
  Module Événements (EVT-01 à EVT-09).
  Chaque méthode suit le même ordre : 1. vérifier le droit (Gate), 2. vérifier l'état, 3. agir.
*/
class EvenementController extends Controller
{
    // EVT-09 : mes événements, avec recherche, filtres et tri
    public function index(Request $request): AnonymousResourceCollection
    {
        $utilisateur = $request->user();

        // Point de départ : les événements que j'organise, que je co-organise ou auxquels je suis invité
        $requete = Evenement::with('categorie')->where(function ($q) use ($utilisateur) {
            $q->where('organisateur_id', $utilisateur->id)
                ->orWhereHas('coOrganisateurs', fn ($co) => $co->where('utilisateur_id', $utilisateur->id))
                ->orWhereHas('invitations', fn ($inv) => $inv->where('email', $utilisateur->email));
        });

        // Filtre par rôle : « organisateur » (j'organise ou co-organise) ou « invite »
        if ($request->role === 'organisateur') {
            $requete->where(fn ($q) => $q->where('organisateur_id', $utilisateur->id)
                ->orWhereHas('coOrganisateurs', fn ($co) => $co->where('utilisateur_id', $utilisateur->id)));
        }
        if ($request->role === 'invite') {
            $requete->whereHas('invitations', fn ($inv) => $inv->where('email', $utilisateur->email));
        }

        // Autres filtres, appliqués seulement s'ils sont remplis
        if ($request->filled('statut')) {
            $requete->where('statut', $request->statut);
        }
        if ($request->filled('categorie')) {
            $requete->where('categorie_id', $request->categorie);
        }
        if ($request->filled('recherche')) {
            $requete->where('titre', 'like', '%'.$request->recherche.'%');
        }

        // Tri : date la plus proche par défaut
        match ($request->tri) {
            'date_lointaine' => $requete->orderByDesc('date_debut'),
            'recent' => $requete->latest(),
            default => $requete->orderBy('date_debut'),
        };

        return EvenementResource::collection($requete->get());
    }

    // EVT-01 / O3 : créer un événement, toujours en brouillon
    public function store(EvenementRequest $request): JsonResponse
    {
        $evenement = new Evenement($request->validated());
        $evenement->organisateur_id = $request->user()->id;
        $evenement->statut = 'brouillon';
        $evenement->save();

        return (new EvenementResource($evenement->load('categorie')))->response()->setStatusCode(201);
    }

    // Page de détail d'un événement
    public function show(Evenement $evenement): EvenementResource
    {
        Gate::authorize('view', $evenement);

        return new EvenementResource($evenement->load('categorie', 'organisateur', 'coOrganisateurs'));
    }

    // EVT-04 : modifier un événement
    public function update(EvenementRequest $request, Evenement $evenement): EvenementResource
    {
        Gate::authorize('update', $evenement);

        if (! $evenement->estModifiable()) {
            abort(422, 'Un événement terminé, annulé ou archivé ne peut plus être modifié.');
        }

        // La capacité ne peut pas descendre sous le nombre de places déjà prises (RG05)
        $capacite = $request->validated('capacite');
        if ($capacite !== null && $capacite < $evenement->placesOccupees()) {
            throw ValidationException::withMessages([
                'capacite' => 'La capacité ne peut pas être inférieure aux '.$evenement->placesOccupees().' places déjà confirmées.',
            ]);
        }

        $evenement->update($request->validated());

        // EVT-04 : si la date ou le lieu a changé, on prévient chaque invité par e-mail
        $changementImportant = $evenement->wasChanged(['date_debut', 'date_fin', 'lieu_nom', 'lieu_adresse']);
        if ($changementImportant && $evenement->statut !== 'brouillon') {
            foreach ($evenement->invitationsAPrevenir() as $invitation) {
                Notification::route('mail', $invitation->email)
                    ->notify(new EvenementModifie($evenement, $invitation));
            }
        }

        return new EvenementResource($evenement->load('categorie'));
    }

    // EVT-06 : supprimer un brouillon (suppression logique : deleted_at est rempli)
    public function destroy(Evenement $evenement): JsonResponse
    {
        Gate::authorize('delete', $evenement);

        if ($evenement->statut !== 'brouillon') {
            abort(422, 'Seul un brouillon peut être supprimé. Un événement publié doit être annulé.');
        }

        $evenement->delete();

        return response()->json(['message' => 'Brouillon supprimé.']);
    }

    // EVT-03 / O4 : publier un brouillon s'il est complet, et créer son lien public
    public function publier(Evenement $evenement): EvenementResource
    {
        Gate::authorize('update', $evenement);

        if ($evenement->statut !== 'brouillon') {
            abort(422, 'Cet événement est déjà publié.');
        }

        $manquantes = $evenement->informationsManquantes();
        if ($manquantes) {
            abort(422, 'Pour publier, ajoutez : '.implode(', ', $manquantes).'.');
        }

        // On n'invite pas des proches à un événement déjà commencé
        if ($evenement->date_debut->isPast()) {
            abort(422, 'La date de début est déjà passée : modifiez-la avant de publier.');
        }

        $evenement->statut = 'publie';
        $evenement->jeton_public = Str::random(40); // lien secret, impossible à deviner (EVT-08)
        $evenement->save();

        return new EvenementResource($evenement->load('categorie'));
    }

    // EVT-05 / O7 : annuler un événement publié ou en cours, avec un motif
    public function annuler(AnnulationRequest $request, Evenement $evenement): EvenementResource
    {
        Gate::authorize('update', $evenement);

        if (! in_array($evenement->statut, ['publie', 'en_cours'])) {
            abort(422, 'Seul un événement publié ou en cours peut être annulé.');
        }

        $evenement->statut = 'annule';
        $evenement->motif_annulation = $request->validated('motif');
        $evenement->save();

        // O7 : chaque invité reçoit le motif de l'annulation par e-mail
        foreach ($evenement->invitationsAPrevenir() as $invitation) {
            Notification::route('mail', $invitation->email)->notify(new EvenementAnnule($evenement));
        }

        return new EvenementResource($evenement->load('categorie'));
    }
}
