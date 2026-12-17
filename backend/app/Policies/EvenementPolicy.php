<?php

namespace App\Policies;

use App\Models\Evenement;
use App\Models\Utilisateur;

/*
  Qui a le droit de faire quoi sur un événement.
  Laravel trouve cette classe tout seul grâce à son nom (Evenement → EvenementPolicy).
  Dans un contrôleur : Gate::authorize('update', $evenement) renvoie une erreur 403 si la règle dit non.
*/
class EvenementPolicy
{
    // Voir l'événement : organisateurs et invités
    public function view(Utilisateur $utilisateur, Evenement $evenement): bool
    {
        return $evenement->estOrganisePar($utilisateur) || $evenement->aInvite($utilisateur);
    }

    // Modifier, publier, annuler : organisateur ou co-organisateur
    public function update(Utilisateur $utilisateur, Evenement $evenement): bool
    {
        return $evenement->estOrganisePar($utilisateur);
    }

    // Supprimer (un brouillon seulement) : l'organisateur principal
    public function delete(Utilisateur $utilisateur, Evenement $evenement): bool
    {
        return $evenement->estCreePar($utilisateur);
    }

    // Ajouter ou retirer des co-organisateurs : l'organisateur principal
    public function gererCoOrganisateurs(Utilisateur $utilisateur, Evenement $evenement): bool
    {
        return $evenement->estCreePar($utilisateur);
    }

    // Voir le budget, ajouter une dépense ou un remboursement : les participants (règle C3)
    public function participerAuBudget(Utilisateur $utilisateur, Evenement $evenement): bool
    {
        return $evenement->participeAuBudget($utilisateur);
    }
}
