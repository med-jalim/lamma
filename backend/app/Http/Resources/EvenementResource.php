<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/*
  Forme du JSON renvoyé pour un événement.
  On choisit ici les champs envoyés à React, et on ajoute le rôle de l'utilisateur connecté.
*/
class EvenementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $utilisateur = $request->user();

        return [
            'id' => $this->id,
            'titre' => $this->titre,
            'description' => $this->description,
            'date_debut' => $this->date_debut?->format('Y-m-d\TH:i'),
            'date_fin' => $this->date_fin?->format('Y-m-d\TH:i'),
            'fuseau' => $this->fuseau,
            'lieu_nom' => $this->lieu_nom,
            'lieu_adresse' => $this->lieu_adresse,
            'lien_carte' => $this->lien_carte,
            'capacite' => $this->capacite,
            'max_accompagnants' => $this->max_accompagnants,
            'visibilite' => $this->visibilite,
            'groupe_id' => $this->groupe_id, // EVT-02 : rempli si l'événement est réservé à un groupe
            'statut' => $this->statut,
            'relances_actives' => $this->relances_actives,
            'motif_annulation' => $this->motif_annulation,
            'categorie' => $this->categorie,
            'recurrence' => $this->recurrence,

            // La couverture peut être une image entière (~100 Ko) : on ne l'envoie pas dans les listes
            'couverture' => $this->when(! $request->routeIs('evenements.index', 'tableau-de-bord'), $this->couverture),

            // Rôle de l'utilisateur connecté : organisateur, co_organisateur ou invite
            'role' => $this->roleDe($utilisateur),

            // Le lien public n'est montré qu'aux organisateurs
            'jeton_public' => $this->when($this->estOrganisePar($utilisateur), $this->jeton_public),

            // Champs ajoutés seulement sur la page de détail (relations chargées par le contrôleur)
            'organisateur' => $this->whenLoaded('organisateur', fn () => [
                'id' => $this->organisateur->id,
                'prenom' => $this->organisateur->prenom,
                'nom' => $this->organisateur->nom,
            ]),
            'co_organisateurs' => $this->whenLoaded('coOrganisateurs', fn () => $this->coOrganisateurs->map(fn ($personne) => [
                'id' => $personne->id,
                'prenom' => $personne->prenom,
                'nom' => $personne->nom,
                'email' => $personne->email,
            ])),
            'groupe' => $this->whenLoaded('groupeReserve', fn () => $this->groupeReserve?->only(['id', 'nom'])),
            'places_occupees' => $this->when($request->routeIs('evenements.show'), fn () => $this->placesOccupees()),

            // Pour un invité connecté : le jeton de SA propre invitation, et ce qu'il a répondu
            'mon_invitation' => $this->when(
                $request->routeIs('evenements.show') && ! $this->estOrganisePar($utilisateur),
                fn () => $this->invitations()
                    ->where(fn ($requete) => $requete->where('utilisateur_id', $utilisateur->id)->orWhere('email', $utilisateur->email))
                    ->first(['jeton', 'statut', 'nb_accompagnants', 'regime'])
                    ?->makeVisible('jeton')
                    ->only(['jeton', 'statut', 'nb_accompagnants', 'regime']),
            ),
        ];
    }

    private function roleDe($utilisateur): string
    {
        if ($this->estCreePar($utilisateur)) {
            return 'organisateur';
        }

        return $this->estOrganisePar($utilisateur) ? 'co_organisateur' : 'invite';
    }
}
