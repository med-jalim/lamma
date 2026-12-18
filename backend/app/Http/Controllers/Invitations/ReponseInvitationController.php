<?php

namespace App\Http\Controllers\Invitations;

use App\Http\Controllers\Controller;
use App\Http\Requests\Invitations\ReponseRequest;
use App\Models\Evenement;
use App\Models\Invitation;
use App\Models\Utilisateur;
use App\Support\Prevenir;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/*
  Côté invité (INV-03) : la page personnelle ouverte depuis l'e-mail, SANS compte.
  Le jeton secret du lien remplace la connexion : seul l'invité le connaît.
*/
class ReponseInvitationController extends Controller
{
    // Afficher l'invitation et l'événement
    public function show(string $jeton): JsonResponse
    {
        return response()->json($this->donnees($this->trouver($jeton)));
    }

    // INV-02 à INV-05, INV-07 : enregistrer ou changer sa réponse
    public function update(ReponseRequest $request, string $jeton): JsonResponse
    {
        $invitation = $this->trouver($jeton);
        $evenement = $invitation->evenement;

        if (! $evenement->accepteDesReponses()) {
            abort(422, 'Cet événement n\'accepte plus de réponses.');
        }

        // INV-04 : pas plus d'accompagnants que la limite de l'organisateur (et aucun si on ne vient pas)
        $accompagnants = $request->validated('reponse') === 'declinee' ? 0 : (int) $request->validated('nb_accompagnants');
        if ($accompagnants > $evenement->max_accompagnants) {
            throw ValidationException::withMessages([
                'nb_accompagnants' => 'Au plus '.$evenement->max_accompagnants.' accompagnant(s) pour cet événement.',
            ]);
        }

        // La transaction verrouille l'événement : deux invités qui répondent en même temps
        // ne peuvent pas prendre la dernière place tous les deux.
        $ancienStatut = $invitation->statut;
        DB::transaction(function () use ($request, $invitation, $accompagnants) {
            Evenement::whereKey($invitation->evenement_id)->lockForUpdate()->first();
            $this->garderSaPlace($invitation, $request->validated('reponse'), $accompagnants);
            $invitation->repondre($request->validated('reponse'), $accompagnants, $request->validated('regime'));
        });

        // Les organisateurs voient la réponse dans leur centre de notifications (seulement si elle a changé)
        if ($invitation->statut !== $ancienStatut) {
            $this->prevenirOrganisateurs($invitation);
        }

        return response()->json($this->donnees($invitation->fresh()));
    }

    /*
      Un invité déjà confirmé ajoute des accompagnants, mais il ne reste pas assez de places :
      on refuse l'ajout. Sinon il passerait en liste d'attente et perdrait la place qu'il avait déjà.
    */
    private function garderSaPlace(Invitation $invitation, string $reponse, int $accompagnants): void
    {
        $ajoute = $accompagnants > $invitation->nb_accompagnants;
        if ($invitation->statut !== 'confirmee' || $reponse !== 'confirmee' || ! $ajoute) {
            return;
        }

        $essai = $invitation->replicate(); // une copie, jamais enregistrée, pour faire le calcul
        $essai->id = $invitation->id;
        $essai->nb_accompagnants = $accompagnants;
        if (! $invitation->evenement->aDeLaPlacePour($essai)) {
            throw ValidationException::withMessages([
                'nb_accompagnants' => 'Il ne reste pas assez de places. Votre place à vous est bien gardée.',
            ]);
        }
    }

    // « Karim vient à … », « Karim ne viendra pas à … » : pour l'organisateur et les co-organisateurs
    private function prevenirOrganisateurs(Invitation $invitation): void
    {
        $evenement = $invitation->evenement;
        $qui = Utilisateur::where('email', $invitation->email)->value('prenom') ?? $invitation->email;
        $phrase = match ($invitation->statut) {
            'confirmee' => 'vient à',
            'peut_etre' => 'viendra peut-être à',
            'liste_attente' => 'est sur liste d\'attente pour',
            default => 'ne viendra pas à',
        };

        $organisateurs = $evenement->coOrganisateurs()->get()->push($evenement->organisateur);
        foreach ($organisateurs as $organisateur) {
            Prevenir::personne($organisateur, 'reponse', $qui.' '.$phrase.' « '.$evenement->titre.' ».', $evenement);
        }
    }

    // L'invitation du jeton, avec son événement (404 si le lien est faux ou l'événement supprimé)
    private function trouver(string $jeton): Invitation
    {
        $invitation = Invitation::with('evenement.categorie', 'evenement.organisateur')->where('jeton', $jeton)->firstOrFail();
        abort_if($invitation->evenement === null, 404);

        return $invitation;
    }

    // Ce que la page de réponse affiche (pas d'autres invités, pas d'adresses e-mail sauf la sienne)
    private function donnees(Invitation $invitation): array
    {
        $evenement = $invitation->evenement;

        return [
            'evenement' => [
                'id' => $evenement->id, // pour le lien « Voir l'événement » d'un invité connecté
                'titre' => $evenement->titre,
                'description' => $evenement->description,
                'couverture' => $evenement->couverture, // EVT-01 : l'image en haut de la page
                'date_debut' => $evenement->date_debut?->format('Y-m-d\TH:i'),
                'date_fin' => $evenement->date_fin?->format('Y-m-d\TH:i'),
                'lieu_nom' => $evenement->lieu_nom,
                'lieu_adresse' => $evenement->lieu_adresse,
                'lien_carte' => $evenement->lien_carte,
                'statut' => $evenement->statut,
                'motif_annulation' => $evenement->motif_annulation,
                'max_accompagnants' => $evenement->max_accompagnants,
                'categorie' => $evenement->categorie,
                'organisateur' => $evenement->organisateur->prenom,
            ],
            'invitation' => [
                'email' => $invitation->email,
                'statut' => $invitation->statut,
                'nb_accompagnants' => $invitation->nb_accompagnants,
                'regime' => $invitation->regime,
            ],
            'peut_repondre' => $evenement->accepteDesReponses(),
            // INV-03 : après la réponse, on propose de créer un compte à ceux qui n'en ont pas
            'a_un_compte' => Utilisateur::where('email', $invitation->email)->exists(),
        ];
    }
}
