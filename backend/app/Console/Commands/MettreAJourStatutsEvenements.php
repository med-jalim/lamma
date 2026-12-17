<?php

namespace App\Console\Commands;

use App\Models\Evenement;
use App\Notifications\ResumeEvenement;
use App\Support\Prevenir;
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

        // O6 : la date de fin est atteinte → terminé, et chaque participant reçoit le résumé (NOT-02)
        $aTerminer = Evenement::whereIn('statut', ['publie', 'en_cours'])
            ->where('date_fin', '<=', now())
            ->get();
        foreach ($aTerminer as $evenement) {
            $evenement->statut = 'termine';
            $evenement->save();
            $this->envoyerResume($evenement);
        }
        $termines = $aTerminer->count();

        // O8 : archivage 90 jours après la fin, ou 30 jours après l'annulation
        $archives = Evenement::where('statut', 'termine')->where('date_fin', '<=', now()->subDays(90))
            ->update(['statut' => 'archive']);
        $archives += Evenement::where('statut', 'annule')->where('updated_at', '<=', now()->subDays(30))
            ->update(['statut' => 'archive']);

        $this->info("En cours : $enCours, terminés : $termines, archivés : $archives");
    }

    // NOT-02 : « Merci d'être venu », avec le nombre de photos et le lien vers l'album
    private function envoyerResume(Evenement $evenement): void
    {
        $participants = $evenement->participantsConfirmes();
        $nbPhotos = $evenement->medias()->where('type', 'photo')->where('statut', 'publie')->count();
        $texte = '« '.$evenement->titre.' » est terminé : partagez vos souvenirs dans l\'album.';

        foreach ($participants as $personne) {
            Prevenir::personne($personne, 'resume', $texte, $evenement, new ResumeEvenement($evenement, $nbPhotos, $participants->count()));
        }
    }
}
