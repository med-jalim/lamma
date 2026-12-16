<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
  EVT-01 : l'image de couverture d'un événement. Elle contient soit :
  - l'adresse d'une photo de notre galerie (Unsplash), soit
  - une image envoyée par l'organisateur, réduite dans le navigateur et gardée en texte
    (« data:image/jpeg;base64,... »), comme la photo de profil : Railway efface les fichiers envoyés.
  255 caractères ne suffisent pas pour une image : on passe en text.
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('evenements', function (Blueprint $table) {
            $table->text('couverture')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('evenements', function (Blueprint $table) {
            $table->string('couverture')->nullable()->change();
        });
    }
};
