<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Artisan;

/*
  Migration « de données » : elle ne change aucune table.
  Au déploiement, elle lance une fois la commande fichiers:vers-r2, qui range dans Cloudflare R2
  les anciennes images gardées dans la base (voir app/Console/Commands/DeplacerFichiersVersR2.php).
  Sur un poste de développement sans R2 (pas de R2_BUCKET), elle ne fait rien.
*/
return new class extends Migration
{
    public function up(): void
    {
        if (! config('filesystems.disks.r2.bucket')) {
            return; // R2 n'est pas configuré ici : rien à déplacer
        }

        Artisan::call('fichiers:vers-r2');
    }

    public function down(): void
    {
        // Rien à défaire : les images restent dans R2.
    }
};
