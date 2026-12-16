<?php

namespace App\Http\Controllers\Evenements;

use App\Http\Controllers\Controller;
use App\Models\Evenement;
use App\Models\Invitation;
use App\Support\Calendrier;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/*
  EVT-11 : « Ajouter à mon agenda » (fichier .ics), depuis trois endroits :
  - la page de l'événement, pour un utilisateur connecté qui a le droit de la voir
  - la page personnelle d'un invité (son jeton suffit, sans compte)
  - la page publique d'un événement « sur lien »
  Le fichier lui-même est fabriqué par App\Support\Calendrier.
*/
class CalendrierController extends Controller
{
    public function pourMoi(Evenement $evenement): Response
    {
        Gate::authorize('view', $evenement);

        return Calendrier::telecharger($evenement, config('app.frontend_url').'/evenements/'.$evenement->id);
    }

    public function pourInvite(string $jeton): Response
    {
        $invitation = Invitation::where('jeton', $jeton)->firstOrFail();

        return Calendrier::telecharger($invitation->evenement, $invitation->lienPersonnel());
    }

    public function pourLienPublic(string $jeton): Response
    {
        $evenement = Evenement::where('jeton_public', $jeton)
            ->where('visibilite', 'lien')
            ->whereIn('statut', ['publie', 'en_cours', 'termine', 'annule'])
            ->firstOrFail();

        return Calendrier::telecharger($evenement, config('app.frontend_url').'/e/'.$jeton);
    }
}
