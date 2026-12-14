<?php

use Database\Seeders\CategorieSeeder;
use Illuminate\Database\Migrations\Migration;

/*
  Les catégories (Anniversaire, Mariage...) sont indispensables pour créer un événement.
  Railway lance « php artisan migrate » à chaque mise en ligne, mais jamais les seeders :
  cette migration remplit donc les catégories automatiquement, en ligne comme en local.
  Le seeder utilise firstOrCreate : aucun doublon si les catégories existent déjà.
*/
return new class extends Migration
{
    public function up(): void
    {
        (new CategorieSeeder)->run();
    }

    public function down(): void
    {
        // Rien à défaire : on garde les catégories
    }
};
