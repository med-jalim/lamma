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
    // Voir l'événement : organisateurs, invités, et membres du groupe à qui il est réservé (EVT-02)
    public function view(Utilisateur $utilisateur, Evenement $evenement): bool
    {
        return $evenement->estOrganisePar($utilisateur)
            || $evenement->aInvite($utilisateur)
            || $evenement->estOuvertAuGroupeDe($utilisateur);
    }

    // Participer sans avoir été invité : les membres du groupe à qui l'événement est réservé (EVT-02)
    public function participer(Utilisateur $utilisateur, Evenement $evenement): bool
    {
        return $evenement->estOuvertAuGroupeDe($utilisateur) && ! $evenement->estOrganisePar($utilisateur);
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
        return $evenement->estParticipantConfirme($utilisateur);
    }

    // Voter dans un sondage (SON-02) : les participants confirmés, qui ont un compte
    public function voter(Utilisateur $utilisateur, Evenement $evenement): bool
    {
        return $evenement->estParticipantConfirme($utilisateur);
    }

    // Lire les échanges et commenter (COM) : les mêmes personnes que l'album
    public function commenter(Utilisateur $utilisateur, Evenement $evenement): bool
    {
        return $this->voirAlbum($utilisateur, $evenement);
    }

    // Voir l'album, aimer et signaler : les organisateurs et toutes les personnes invitées
    public function voirAlbum(Utilisateur $utilisateur, Evenement $evenement): bool
    {
        return $evenement->estOrganisePar($utilisateur) || $evenement->aInvite($utilisateur);
    }

    /*
      Ajouter des photos : les organisateurs et les invités qui ont confirmé leur venue,
      quand l'événement est publié, en cours ou terminé (pas en brouillon, ni annulé, ni archivé).
    */
    public function ajouterMedias(Utilisateur $utilisateur, Evenement $evenement): bool
    {
        return in_array($evenement->statut, ['publie', 'en_cours', 'termine'])
            && $evenement->estParticipantConfirme($utilisateur);
    }
}
