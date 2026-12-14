<?php

namespace App\Console\Commands;

use App\Models\Evenement;
use Illuminate\Console\Command;

/*
  Changements automatiques de statut (opérations O5, O6 et O8 du MCT).
  Lancée régulièrement par le planificateur (voir routes/console.php).
  Commande manuelle : php artisan evenements:statuts
*/
class MettreAJourStatutsEvenements extends Command
{
    protected $signature = 'evenements:statuts';

    protected $description = 'Passe les événements en cours, terminés ou archivés selon leurs dates';

    public function handle(): void
    {
        // O5 : la date de début est atteinte → en cours
        $enCours = Evenement::where('statut', 'publie')
            ->where('date_debut', '<=', now())
            ->update(['statut' => 'en_cours']);

        // O6 : la date de fin est atteinte → terminé
        $termines = Evenement::whereIn('statut', ['publie', 'en_cours'])
            ->where('date_fin', '<=', now())
            ->update(['statut' => 'termine']);

        // O8 : archivage 90 jours après la fin, ou 30 jours après l'annulation
        $archives = Evenement::where('statut', 'termine')->where('date_fin', '<=', now()->subDays(90))
            ->update(['statut' => 'archive']);
        $archives += Evenement::where('statut', 'annule')->where('updated_at', '<=', now()->subDays(30))
            ->update(['statut' => 'archive']);

        $this->info("En cours : $enCours, terminés : $termines, archivés : $archives");
    }
}
