<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
  AUT-05 : la photo de profil est gardée DANS la base, sous forme de texte (« data:image/jpeg;base64,... »).
  Pourquoi pas un fichier ? Railway efface les fichiers envoyés à chaque déploiement.
  La photo est réduite à 256 × 256 pixels dans le navigateur : elle pèse environ 20 Ko.
  Une colonne string (255 caractères) est trop petite : on passe en text.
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
