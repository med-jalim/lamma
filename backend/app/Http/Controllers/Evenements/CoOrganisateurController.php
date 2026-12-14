<?php

namespace App\Http\Controllers\Evenements;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\EmailRequest;
use App\Models\Evenement;
use App\Models\Utilisateur;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/*
  Co-organisateurs (EVT-07) : des personnes qui ont un compte Lamma
  et qui aident l'organisateur à gérer l'événement.
*/
class CoOrganisateurController extends Controller
{
    // Ajouter un co-organisateur à partir de son adresse e-mail
    public function store(EmailRequest $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('gererCoOrganisateurs', $evenement);

        $personne = Utilisateur::where('email', $request->email)->first();

        if (! $personne || ! $personne->hasVerifiedEmail()) {
            throw ValidationException::withMessages(['email' => 'Aucun compte Lamma actif avec cette adresse.']);
        }
        if ($evenement->estOrganisePar($personne)) {
            throw ValidationException::withMessages(['email' => 'Cette personne organise déjà l\'événement.']);
        }

        $evenement->coOrganisateurs()->attach($personne->id);

        return response()->json([
            'message' => $personne->prenom.' est maintenant co-organisateur.',
            'co_organisateur' => ['id' => $personne->id, 'prenom' => $personne->prenom, 'nom' => $personne->nom, 'email' => $personne->email],
        ], 201);
    }

    // Retirer un co-organisateur
    public function destroy(Evenement $evenement, Utilisateur $utilisateur): JsonResponse
    {
        Gate::authorize('gererCoOrganisateurs', $evenement);

        $evenement->coOrganisateurs()->detach($utilisateur->id);

        return response()->json(['message' => 'Co-organisateur retiré.']);
    }
}
