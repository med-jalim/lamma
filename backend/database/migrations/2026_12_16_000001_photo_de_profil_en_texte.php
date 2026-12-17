<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
  AUT-05 : la colonne « photo » passe en text.
  Au départ, la photo était gardée dans la base en texte (« data:image/jpeg;base64,... »).
  Depuis, les fichiers sont rangés dans Cloudflare R2 et la colonne garde seulement leur adresse
  (voir app/Support/Fichiers.php et la commande fichiers:vers-r2).
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('utilisateurs', function (Blueprint $table) {
            $table->text('photo')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('utilisateurs', function (Blueprint $table) {
            $table->string('photo')->nullable()->change();
        });
    }
};
