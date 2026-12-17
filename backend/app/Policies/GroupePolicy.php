<?php

namespace App\Policies;

use App\Models\Groupe;
use App\Models\Utilisateur;

/*
  Qui a le droit de faire quoi sur un groupe.
  Laravel trouve cette classe tout seul grâce à son nom (Groupe → GroupePolicy).
*/
class GroupePolicy
{
    // Voir le groupe et l'inviter à un événement : ses membres
    public function view(Utilisateur $utilisateur, Groupe $groupe): bool
    {
        return $groupe->aPourMembre($utilisateur);
    }

    // Modifier, ajouter ou retirer des membres, supprimer : ses administrateurs
    public function update(Utilisateur $utilisateur, Groupe $groupe): bool
    {
        return $groupe->aPourAdmin($utilisateur);
    }
}
