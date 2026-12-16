<?php

namespace App\Http\Controllers\Evenements;

use App\Http\Controllers\Controller;
use App\Models\Evenement;
use Illuminate\Http\JsonResponse;

/*
  Page publique d'un événement (EVT-08), ouverte sans compte grâce au lien secret.
  Seuls les événements « sur lien » et déjà publiés sont visibles.
  On renvoie peu d'informations : pas d'e-mails, pas de liste d'invités.
*/
class PagePubliqueController extends Controller
{
    public function show(string $jeton): JsonResponse
    {
        $evenement = Evenement::with('categorie', 'organisateur')
            ->where('jeton_public', $jeton)
            ->where('visibilite', 'lien')
            ->whereIn('statut', ['publie', 'en_cours', 'termine', 'annule'])
            ->firstOrFail(); // sinon erreur 404 : on ne dit pas si le lien a existé

        return response()->json([
            'titre' => $evenement->titre,
            'description' => $evenement->description,
            'date_debut' => $evenement->date_debut?->format('Y-m-d\TH:i'),
            'date_fin' => $evenement->date_fin?->format('Y-m-d\TH:i'),
            'lieu_nom' => $evenement->lieu_nom,
            'lieu_adresse' => $evenement->lieu_adresse,
            'couverture' => $evenement->couverture, // EVT-01 : l'image en haut de la page
            'lien_carte' => $evenement->lien_carte,
            'statut' => $evenement->statut,
            'motif_annulation' => $evenement->motif_annulation,
            'categorie' => $evenement->categorie,
            'organisateur' => $evenement->organisateur->prenom,
        ]);
    }
}
