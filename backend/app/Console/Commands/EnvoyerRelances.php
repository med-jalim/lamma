<?php

namespace App\Console\Commands;

use App\Models\Invitation;
use App\Notifications\RelanceInvitation;
use App\Support\Prevenir;
use Illuminate\Console\Command;

/*
  INV-06 : relancer les invités qui n'ont pas répondu, 7 jours puis 2 jours avant l'événement.
  Lancée une fois par jour (routes/console.php). L'organisateur peut couper les relances
  avec l'option « relances_actives » de l'événement.
*/
class EnvoyerRelances extends Command
{
    protected $signature = 'invitations:relances';

    protected $description = 'Relance les invités sans réponse 7 jours et 2 jours avant l\'événement';

    public function handle(): void
    {
        $dans7Jours = today()->addDays(7)->toDateString();
        $dans2Jours = today()->addDays(2)->toDateString();

        $invitations = Invitation::with('evenement.organisateur')
            ->where('statut', 'sans_reponse')
            // pas deux relances le même jour, même si la commande est lancée deux fois
            ->where(fn ($requete) => $requete->whereNull('date_relance')->orWhereDate('date_relance', '<', today()))
            ->whereHas('evenement', fn ($requete) => $requete
                ->where('statut', 'publie')
                ->where('relances_actives', true)
                ->where(fn ($dates) => $dates->whereDate('date_debut', $dans7Jours)->orWhereDate('date_debut', $dans2Jours)))
            ->get();

        foreach ($invitations as $invitation) {
            Prevenir::personne($invitation->email, 'relance', '« '.$invitation->evenement->titre.' » approche : répondez à l\'invitation pour aider l\'organisateur.',
                $invitation->evenement, new RelanceInvitation($invitation->evenement, $invitation));

            $invitation->date_relance = now();
            $invitation->save();
        }

        $this->info($invitations->count().' relance(s) envoyée(s).');
    }
}
