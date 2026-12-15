<?php

namespace App\Policies;

use App\Models\Tache;
use App\Models\Utilisateur;

/*
  Qui a le droit de faire quoi sur une tâche.
  - Les organisateurs gèrent tout (créer, modifier, supprimer).
  - Un invité peut prendre une tâche libre (TAC-02) et faire avancer SES tâches.
*/
class TachePolicy
{
    // Modifier ou supprimer : organisateur ou co-organisateur
    public function update(Utilisateur $utilisateur, Tache $tache): bool
    {
        return $tache->evenement->estOrganisePar($utilisateur);
    }

    public function delete(Utilisateur $utilisateur, Tache $tache): bool
    {
        return $this->update($utilisateur, $tache);
    }

    // TAC-02 : prendre une tâche libre, si on participe à l'événement
    public function prendre(Utilisateur $utilisateur, Tache $tache): bool
    {
        $evenement = $tache->evenement;

        return $tache->estLibre() && ($evenement->estOrganisePar($utilisateur) || $evenement->aInvite($utilisateur));
    }

    // Rendre une tâche qu'on avait prise
    public function liberer(Utilisateur $utilisateur, Tache $tache): bool
    {
        return $tache->estConfieeA($utilisateur);
    }

    // TAC-03 : changer le statut : les organisateurs, ou le responsable de la tâche
    public function changerStatut(Utilisateur $utilisateur, Tache $tache): bool
    {
        return $tache->estConfieeA($utilisateur) || $this->update($utilisateur, $tache);
    }
}
