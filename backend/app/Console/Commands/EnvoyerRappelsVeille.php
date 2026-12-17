<?php

namespace App\Console\Commands;

use App\Models\Evenement;
use App\Notifications\RappelVeille;
use App\Support\Prevenir;
use Illuminate\Console\Command;

/*
  NOT-02 : la veille d'un événement publié, prévenir les organisateurs et les invités qui viennent.
  Lancée une fois par jour à 18 h (routes/console.php) : chaque événement n'a donc qu'un seul rappel.
*/
class EnvoyerRappelsVeille extends Command
{
    protected $signature = 'evenements:rappels-veille';

    protected $description = 'Rappelle l\'événement du lendemain aux personnes qui viennent';

    public function handle(): void
    {
        $evenements = Evenement::with('organisateur', 'coOrganisateurs')
            ->where('statut', 'publie')
            ->whereDate('date_debut', today()->addDay())
            ->get();

        $envois = 0;
        foreach ($evenements as $evenement) {
            $texte = 'C\'est demain : « '.$evenement->titre.' » à '.$evenement->date_debut->format('H:i').'.';

            // Les organisateurs
            foreach ($evenement->coOrganisateurs->push($evenement->organisateur) as $organisateur) {
                Prevenir::personne($organisateur, 'rappel_veille', $texte, $evenement, new RappelVeille($evenement));
                $envois++;
            }

            // Les invités qui ont confirmé (avec leur lien personnel, qui marche même sans compte)
            foreach ($evenement->invitations()->where('statut', 'confirmee')->get() as $invitation) {
                Prevenir::personne($invitation->email, 'rappel_veille', $texte, $evenement, new RappelVeille($evenement, $invitation));
                $envois++;
            }
        }

        $this->info($envois.' rappel(s) envoyé(s).');
    }
}
