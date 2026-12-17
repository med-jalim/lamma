<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Journal;
use App\Models\Utilisateur;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/*
  ADM-01 : lister, suspendre et supprimer des comptes.
  Chaque action est inscrite au journal (ADM-04). Un administrateur ne peut pas agir sur son propre compte
  (il ne doit pas pouvoir s'enfermer dehors par erreur), ni sur un autre administrateur.
*/
class CompteController extends Controller
{
    // ?recherche=karim&statut=suspendu ; 20 comptes par page, les plus récents d'abord
    public function index(Request $request): JsonResponse
    {
        $comptes = Utilisateur::where('statut_compte', '!=', 'supprime')
            ->when($request->filled('statut'), fn ($requete) => $requete->where('statut_compte', $request->statut))
            ->when($request->filled('recherche'), function ($requete) use ($request) {
                $mot = '%'.$request->recherche.'%';
                $requete->where(fn ($ou) => $ou->where('prenom', 'like', $mot)->orWhere('nom', 'like', $mot)->orWhere('email', 'like', $mot));
            })
            ->withCount('evenementsOrganises')
            ->latest('id')
            ->paginate(20);

        return response()->json([
            'comptes' => collect($comptes->items())->map(fn ($compte) => [
                'id' => $compte->id,
                'prenom' => $compte->prenom,
                'nom' => $compte->nom,
                'email' => $compte->email,
                'photo' => $compte->photo,
                'role' => $compte->role,
                'statut' => $compte->statut_compte,
                'inscrit_le' => $compte->created_at->toIso8601String(),
                'nb_evenements' => $compte->evenements_organises_count,
            ]),
            'page' => $comptes->currentPage(),
            'pages' => $comptes->lastPage(),
            'total' => $comptes->total(),
        ]);
    }

    public function suspendre(Request $request, Utilisateur $utilisateur): JsonResponse
    {
        $this->verifier($request, $utilisateur);
        abort_if($utilisateur->statut_compte !== 'actif', 422, 'Ce compte n\'est pas actif.');

        $utilisateur->statut_compte = 'suspendu';
        $utilisateur->save();
        $utilisateur->tokens()->delete(); // il est déconnecté tout de suite, sur tous ses appareils

        Journal::noter($request->user(), 'compte_suspendu', $this->decrire($utilisateur));

        return response()->json(['message' => $utilisateur->prenom.' ne peut plus se connecter.']);
    }

    public function reactiver(Request $request, Utilisateur $utilisateur): JsonResponse
    {
        $this->verifier($request, $utilisateur);
        abort_if($utilisateur->statut_compte !== 'suspendu', 422, 'Ce compte n\'est pas suspendu.');

        $utilisateur->statut_compte = 'actif';
        $utilisateur->save();

        Journal::noter($request->user(), 'compte_reactive', $this->decrire($utilisateur));

        return response()->json(['message' => $utilisateur->prenom.' peut de nouveau se connecter.']);
    }

    // La même suppression que celle que chacun peut faire depuis son profil (AUT-08) : l'anonymisation
    public function destroy(Request $request, Utilisateur $utilisateur): JsonResponse
    {
        $this->verifier($request, $utilisateur);
        abort_if($utilisateur->statut_compte === 'supprime', 422, 'Ce compte est déjà supprimé.');

        // On écrit le journal avant : après, le nom et l'e-mail sont effacés
        Journal::noter($request->user(), 'compte_supprime', $this->decrire($utilisateur));
        $utilisateur->anonymiser();

        return response()->json(['message' => 'Le compte a été supprimé.']);
    }

    private function verifier(Request $request, Utilisateur $utilisateur): void
    {
        abort_if($utilisateur->id === $request->user()->id, 422, 'Vous ne pouvez pas agir sur votre propre compte ici.');
        abort_if($utilisateur->estAdmin(), 422, 'On ne peut pas agir sur le compte d\'un autre administrateur.');
    }

    private function decrire(Utilisateur $utilisateur): string
    {
        return 'Compte de '.$utilisateur->prenom.' '.$utilisateur->nom.' ('.$utilisateur->email.')';
    }
}
