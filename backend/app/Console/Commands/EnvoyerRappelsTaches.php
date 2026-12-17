<?php

namespace App\Console\Commands;

use App\Models\Tache;
use App\Notifications\RappelTache;
use App\Support\Prevenir;
use Illuminate\Console\Command;

/*
  TAC-04 : rappeler au responsable une tâche dont l'échéance arrive dans moins de 24 heures.
  Lancée toutes les heures (routes/console.php). date_rappel évite d'envoyer deux fois le même rappel.
*/
class EnvoyerRappelsTaches extends Command
{
    protected $signature = 'taches:rappels';

    protected $description = 'Rappelle aux responsables les tâches dont l\'échéance est dans moins de 24 heures';

    public function handle(): void
    {
        $taches = Tache::with('responsable', 'evenement')
            ->whereNotNull('responsable_id')
            ->whereIn('statut', ['a_faire', 'en_cours']) // une tâche finie ou annulée n'a pas besoin de rappel
            ->whereNull('date_rappel')
            ->whereBetween('echeance', [now(), now()->addDay()])
            ->get();

        foreach ($taches as $tache) {
            Prevenir::personne($tache->responsable, 'rappel_tache', 'Rappel : « '.$tache->titre.' » est à faire avant le '.$tache->echeance->format('d/m à H:i').'.',
                $tache->evenement, new RappelTache($tache));

            $tache->date_rappel = now();
            $tache->save();
        }

        $this->info($taches->count().' rappel(s) envoyé(s).');
    }
}
