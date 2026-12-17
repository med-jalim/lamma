<?php

namespace App\Console\Commands;

use App\Models\Evenement;
use App\Models\Utilisateur;
use App\Support\Fichiers;
use Illuminate\Console\Command;

/*
  À lancer une fois : php artisan fichiers:vers-r2
  Avant R2, les photos de profil et les couvertures envoyées étaient gardées DANS la base,
  en texte « data:image/jpeg;base64,... ». Cette commande les range dans R2 et remplace
  le texte par l'adresse du fichier. Elle fait aussi pointer les couvertures de l'ancienne galerie
  (Unsplash) vers nos copies dans R2. On peut la relancer sans risque : elle ne traite que
  ce qui commence encore par « data: » ou par l'adresse d'Unsplash.
*/
class DeplacerFichiersVersR2 extends Command
{
    protected $signature = 'fichiers:vers-r2';

    protected $description = 'Déplace les anciennes images gardées dans la base vers Cloudflare R2';

    public function handle(): int
    {
        $photos = 0;
        foreach (Utilisateur::where('photo', 'like', 'data:%')->get() as $utilisateur) {
            $utilisateur->update(['photo' => $this->versR2($utilisateur->photo, 'photos')]);
            $photos++;
        }

        // withTrashed : on déplace aussi les images des brouillons supprimés
        $couvertures = 0;
        foreach (Evenement::withTrashed()->where('couverture', 'like', 'data:%')->get() as $evenement) {
            $evenement->update(['couverture' => $this->versR2($evenement->couverture, 'couvertures')]);
            $couvertures++;
        }

        // Les couvertures choisies dans la galerie quand elle était chez Unsplash :
        // « https://images.unsplash.com/photo-123?... » devient « .../site/photos/photo-123-1200.webp »
        $galerie = 0;
        foreach (Evenement::withTrashed()->where('couverture', 'like', 'https://images.unsplash.com/%')->get() as $evenement) {
            $id = strtok(substr($evenement->couverture, strlen('https://images.unsplash.com/')), '?');
            $evenement->update(['couverture' => Fichiers::adresseGalerie().$id.'-1200.webp']);
            $galerie++;
        }

        $this->info("$photos photo(s) de profil, $couvertures couverture(s) envoyée(s) et $galerie couverture(s) de la galerie passées à R2.");

        return self::SUCCESS;
    }

    // « data:image/png;base64,AAAA... » → le fichier PNG dans R2 → son adresse
    private function versR2(string $texte, string $dossier): string
    {
        [$entete, $donnees] = explode(',', $texte, 2);         // « data:image/png;base64 » et « AAAA... »
        $type = explode(';', substr($entete, 5))[0];          // « image/png »
        $extension = ['image/png' => 'png', 'image/webp' => 'webp'][$type] ?? 'jpg';

        return Fichiers::envoyerContenu(base64_decode($donnees), $extension, $dossier);
    }
}
