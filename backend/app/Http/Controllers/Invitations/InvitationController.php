<?php

namespace App\Http\Controllers\Invitations;

use App\Http\Controllers\Controller;
use App\Http\Requests\Invitations\InvitationRequest;
use App\Models\Evenement;
use App\Models\Invitation;
use App\Models\Utilisateur;
use App\Notifications\InvitationRecue;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Notification;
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

        if (! $evenement->accepteDesReponses()) {
            abort(422, 'Publiez l\'événement avant d\'envoyer les invitations.');
        }

        // Adresses nettoyées : minuscules, sans espaces, sans doublons
        $emails = collect($request->validated('emails'))
            ->map(fn ($email) => Str::lower(trim($email)))
            ->unique();

        // On ne réinvite pas quelqu'un qui l'est déjà (C5), ni les organisateurs eux-mêmes
        $dejaInvitees = $evenement->invitations()->whereIn('email', $emails)->pluck('email');
        $organisateurs = $evenement->coOrganisateurs()->pluck('email')->push($evenement->organisateur->email);
        $nouvelles = $emails->diff($dejaInvitees)->diff($organisateurs);

        foreach ($nouvelles as $email) {
            $invitation = new Invitation;
            $invitation->evenement_id = $evenement->id;
            $invitation->email = $email;
            $invitation->utilisateur_id = Utilisateur::where('email', $email)->value('id'); // vide sans compte
            $invitation->jeton = Str::random(64); // lien personnel secret
            $invitation->date_envoi = now();
            $invitation->save();

            Notification::route('mail', $email)->notify(new InvitationRecue($evenement, $invitation));
        }

        return response()->json([
            'message' => $this->messageEnvoi($nouvelles->count(), $emails->count() - $nouvelles->count()),
            ...$this->listeEtCompteurs($evenement),
        ], 201);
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
            ]),
            'compteurs' => $evenement->compteurs(),
            'places_occupees' => $evenement->placesOccupees(),
        ];
    }

    // Phrase de confirmation, par exemple « 3 invitations envoyées (1 adresse était déjà invitée). »
    private function messageEnvoi(int $envoyees, int $ignorees): string
    {
        $message = $envoyees === 1 ? '1 invitation envoyée' : $envoyees.' invitations envoyées';
        if ($ignorees > 0) {
            $message .= $ignorees === 1 ? ' (1 adresse était déjà invitée)' : ' ('.$ignorees.' adresses étaient déjà invitées)';
        }

        return $message.'.';
    }
}
