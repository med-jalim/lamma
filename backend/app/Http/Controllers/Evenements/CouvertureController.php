<?php

namespace App\Http\Controllers\Evenements;

use App\Http\Controllers\Controller;
use App\Http\Resources\EvenementResource;
use App\Models\Evenement;
use App\Support\Fichiers;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/*
  EVT-01 : l'image de couverture d'un événement.
  L'organisateur choisit une photo de notre galerie, ou envoie la sienne.
*/
class CouvertureController extends Controller
{
    public function store(Request $request, Evenement $evenement): EvenementResource
    {
        Gate::authorize('update', $evenement);

        $request->validate([
            // Soit une photo de notre galerie (rangée dans R2, dossier site/photos/)...
            'galerie' => ['required_without:image', 'nullable', 'string', 'max:500', 'starts_with:'.Fichiers::adresseGalerie()],
            // ...soit une image envoyée (déjà réduite par le navigateur) : JPEG, PNG ou WebP, 2 Mo au plus
            'image' => ['required_without:galerie', 'nullable', 'image', 'mimes:jpeg,png,webp', 'max:2048'],
        ], [
            'image.image' => 'Choisissez une image (JPEG, PNG ou WebP).',
            'image.mimes' => 'Choisissez une image (JPEG, PNG ou WebP).',
            'image.max' => 'L\'image est trop lourde (2 Mo au plus).',
        ]);

        // Une image envoyée est rangée dans Cloudflare R2 ; une photo de la galerie garde son adresse
        $couverture = $request->hasFile('image')
            ? Fichiers::envoyer($request->file('image'), 'couvertures')
            : $request->galerie;

        $ancienne = $evenement->couverture;
        $evenement->update(['couverture' => $couverture]);
        Fichiers::supprimer($ancienne); // l'ancienne image ne sert plus (ignoré si c'était la galerie)

        return new EvenementResource($evenement->load('categorie'));
    }

    public function destroy(Evenement $evenement): JsonResponse
    {
        Gate::authorize('update', $evenement);

        Fichiers::supprimer($evenement->couverture);
        $evenement->update(['couverture' => null]);

        return response()->json(['message' => 'Couverture retirée.']);
    }
}
