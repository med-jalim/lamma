<?php

namespace App\Http\Controllers\Evenements;

use App\Http\Controllers\Controller;
use App\Http\Resources\EvenementResource;
use App\Models\Evenement;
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
            // Soit une photo de la galerie (une adresse Unsplash)...
            'galerie' => ['required_without:image', 'nullable', 'string', 'max:500', 'starts_with:https://images.unsplash.com/'],
            // ...soit une image envoyée (déjà réduite par le navigateur) : JPEG, PNG ou WebP, 2 Mo au plus
            'image' => ['required_without:galerie', 'nullable', 'image', 'mimes:jpeg,png,webp', 'max:2048'],
        ], [
            'image.image' => 'Choisissez une image (JPEG, PNG ou WebP).',
            'image.mimes' => 'Choisissez une image (JPEG, PNG ou WebP).',
            'image.max' => 'L\'image est trop lourde (2 Mo au plus).',
        ]);

        if ($request->hasFile('image')) {
            $fichier = $request->file('image');
            $couverture = 'data:'.$fichier->getMimeType().';base64,'.base64_encode($fichier->get());
        } else {
            $couverture = $request->galerie;
        }

        $evenement->update(['couverture' => $couverture]);

        return new EvenementResource($evenement->load('categorie'));
    }

    public function destroy(Evenement $evenement): JsonResponse
    {
        Gate::authorize('update', $evenement);

        $evenement->update(['couverture' => null]);

        return response()->json(['message' => 'Couverture retirée.']);
    }
}
