<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
  EVT-01 : la colonne « couverture » passe en text. Elle contient une adresse :
  - celle d'une photo de notre galerie (Unsplash), ou
  - celle d'une image envoyée par l'organisateur et rangée dans Cloudflare R2 (voir app/Support/Fichiers.php).
  Au départ, l'image envoyée était gardée en texte dans la base : la commande fichiers:vers-r2 les a déplacées.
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
