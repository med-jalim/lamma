<?php

namespace App\Http\Controllers\Invitations;

use App\Http\Controllers\Controller;
use App\Models\Evenement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/*
  EVT-02 : un membre du groupe participe à un événement réservé à son groupe, sans attendre d'invitation.
  On lui crée sa propre invitation : ensuite il répond sur la même page que les autres invités,
  donc les places, la liste d'attente, le budget et les votes fonctionnent sans code en plus.
*/
class ParticipationController extends Controller
{
    public function store(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('participer', $evenement);
        abort_unless($evenement->accepteDesReponses(), 422, 'Cet événement n\'accepte plus de réponses.');

        $email = $request->user()->email;

        // Le verrou évite deux invitations si la personne clique deux fois très vite
        $invitation = DB::transaction(function () use ($evenement, $email) {
            Evenement::whereKey($evenement->id)->lockForUpdate()->first();

            return $evenement->invitations()->where('email', $email)->first() ?? $evenement->creerInvitation($email);
        });

        return response()->json(['jeton' => $invitation->jeton], 201);
    }
}
