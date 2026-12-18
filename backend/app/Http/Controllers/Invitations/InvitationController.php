<?php

namespace App\Http\Controllers\Invitations;

use App\Http\Controllers\Controller;
use App\Http\Requests\Invitations\InvitationRequest;
use App\Models\Evenement;
use App\Models\Groupe;
use App\Models\Invitation;
use App\Models\Utilisateur;
use App\Notifications\InvitationRecue;
use App\Notifications\RelanceInvitation;
use App\Support\Prevenir;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

/*
  Côté organisateur : la liste des invités, l'envoi des invitations et le retrait d'un invité.
  Toutes les actions sont réservées à l'organisateur et aux co-organisateurs (règle « update »).
*/
class InvitationController extends Controller
{
    // INV-08 : liste des invités et compteurs
    public function index(Evenement $evenement): JsonResponse
    {
        Gate::authorize('update', $evenement);

        return response()->json($this->listeEtCompteurs($evenement));
    }

    // INV-01 et INV-02 : inviter plusieurs adresses et leur envoyer l'e-mail d'invitation
    public function store(InvitationRequest $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('update', $evenement);

        [$envoyees, $ignorees] = $this->inviter($evenement, collect($request->validated('emails')));

        return response()->json([
            'message' => $this->messageEnvoi($envoyees, $ignorees).'.',
            ...$this->listeEtCompteurs($evenement),
        ], 201);
    }

    // GRP-03 : inviter tous les membres d'un de mes groupes en une seule action
    public function inviterGroupe(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('update', $evenement);
        $request->validate(['groupe_id' => ['required', 'integer']]);
        $groupe = Groupe::findOrFail($request->groupe_id);
        Gate::authorize('view', $groupe); // seulement un groupe dont je fais partie

        // Les membres du groupe, sauf les organisateurs (souvent membres eux aussi)
        $emails = $groupe->membres()->pluck('email')->diff($this->emailsOrganisateurs($evenement));
        [$envoyees, $ignorees] = $this->inviter($evenement, $emails);
        $evenement->groupes()->syncWithoutDetaching([$groupe->id]); // on garde la trace (INVITER_GROUPE)

        return response()->json([
            'message' => '« '.$groupe->nom.' » : '.Str::lcfirst($this->messageEnvoi($envoyees, $ignorees)).'.',
            ...$this->listeEtCompteurs($evenement),
        ], 201);
    }

    /*
      Crée les invitations et envoie les e-mails. Utilisé par store() et inviterGroupe().
      Renvoie [nombre d'invitations envoyées, nombre d'adresses ignorées].
    */
    private function inviter(Evenement $evenement, Collection $emails): array
    {
        if (! $evenement->accepteDesReponses()) {
            abort(422, 'Publiez l\'événement avant d\'envoyer les invitations.');
        }

        // Adresses nettoyées : minuscules, sans espaces, sans doublons
        $emails = $emails->map(fn ($email) => Str::lower(trim($email)))->unique();

        // On ne réinvite pas quelqu'un qui l'est déjà (C5), ni les organisateurs eux-mêmes
        $dejaInvitees = $evenement->invitations()->whereIn('email', $emails)->pluck('email');
        $nouvelles = $emails->diff($dejaInvitees)->diff($this->emailsOrganisateurs($evenement));

        foreach ($nouvelles as $email) {
            $invitation = new Invitation;
            $invitation->evenement_id = $evenement->id;
            $invitation->email = $email;
            $invitation->utilisateur_id = Utilisateur::where('email', $email)->value('id'); // vide sans compte
            $invitation->jeton = Str::random(64); // lien personnel secret
            $invitation->date_envoi = now();
            $invitation->save();

            Prevenir::personne($email, 'invitation', $evenement->organisateur->prenom.' vous invite à « '.$evenement->titre.' ».',
                $evenement, new InvitationRecue($evenement, $invitation));
        }

        return [$nouvelles->count(), $emails->count() - $nouvelles->count()];
    }

    // INV-06 : relancer tout de suite un invité qui n'a pas répondu (en plus des relances automatiques)
    public function relancer(Evenement $evenement, Invitation $invitation): JsonResponse
    {
        Gate::authorize('update', $evenement);
        abort_if($invitation->evenement_id !== $evenement->id, 404);
        abort_unless($evenement->accepteDesReponses(), 422, 'Cet événement n\'accepte plus de réponses.');
        abort_unless($invitation->peutEtreRelancee(), 422, 'Cette personne a déjà répondu, ou vient de recevoir un e-mail.');

        Prevenir::personne($invitation->email, 'relance', $evenement->organisateur->prenom.' attend votre réponse pour « '.$evenement->titre.' ».',
            $evenement, new RelanceInvitation($evenement, $invitation));
        $invitation->date_relance = now();
        $invitation->save();

        return response()->json([
            'message' => 'Rappel envoyé à '.$invitation->email.'.',
            ...$this->listeEtCompteurs($evenement),
        ]);
    }

    // Retirer un invité. S'il était confirmé, sa place revient à la liste d'attente (INV-07).
    public function destroy(Evenement $evenement, Invitation $invitation): JsonResponse
    {
        Gate::authorize('update', $evenement);
        abort_if($invitation->evenement_id !== $evenement->id, 404);

        DB::transaction(function () use ($evenement, $invitation) {
            $invitation->delete();
            $evenement->promouvoirListeAttente();
        });

        return response()->json([
            'message' => 'Invité retiré.',
            ...$this->listeEtCompteurs($evenement),
        ]);
    }

    // Les adresses de l'organisateur et des co-organisateurs : on ne les invite jamais
    private function emailsOrganisateurs(Evenement $evenement): Collection
    {
        return $evenement->coOrganisateurs()->pluck('email')->push($evenement->organisateur->email);
    }

    // Ce que React affiche : les invités (sans leur jeton secret) et les compteurs
    private function listeEtCompteurs(Evenement $evenement): array
    {
        $invitations = $evenement->invitations()->with('utilisateur:id,prenom,nom')->orderBy('created_at')->get();

        return [
            'invitations' => $invitations->map(fn ($invitation) => [
                'id' => $invitation->id,
                'email' => $invitation->email,
                'nom' => $invitation->utilisateur ? $invitation->utilisateur->prenom.' '.$invitation->utilisateur->nom : null,
                'statut' => $invitation->statut,
                'nb_accompagnants' => $invitation->nb_accompagnants,
                'regime' => $invitation->regime,
                'peut_etre_relancee' => $invitation->peutEtreRelancee(),
            ]),
            'compteurs' => $evenement->compteurs(),
            'places_occupees' => $evenement->placesOccupees(),
        ];
    }

    // Phrase de confirmation, par exemple « 3 invitations envoyées (1 adresse était déjà invitée) »
    // (les organisateurs comptent parmi les adresses « déjà invitées »)
    private function messageEnvoi(int $envoyees, int $ignorees): string
    {
        $message = $envoyees === 1 ? '1 invitation envoyée' : $envoyees.' invitations envoyées';
        if ($ignorees > 0) {
            $message .= $ignorees === 1 ? ' (1 adresse était déjà invitée)' : ' ('.$ignorees.' adresses étaient déjà invitées)';
        }

        return $message;
    }
}
