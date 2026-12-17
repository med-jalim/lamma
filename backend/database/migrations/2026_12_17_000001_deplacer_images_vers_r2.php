<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Artisan;

/*
  Migration « de données » : elle ne change aucune table.
  Au déploiement, elle lance une fois la commande fichiers:vers-r2, qui range dans Cloudflare R2
  les anciennes images gardées dans la base (voir app/Console/Commands/DeplacerFichiersVersR2.php).
  Si R2 n'est pas configuré, la migration échoue et Railway garde l'ancienne version en ligne.
*/
return new class extends Migration
{
    public function up(): void
    {
        Artisan::call('fichiers:vers-r2');
    }

    public function down(): void
    {
        // Rien à défaire : les images restent dans R2.
    }
};
