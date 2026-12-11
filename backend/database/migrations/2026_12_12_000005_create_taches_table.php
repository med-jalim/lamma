<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Tables TACHE et MODELE_TACHE du MLD
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('taches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('evenement_id')->constrained('evenements')->cascadeOnDelete();

            // Une tâche a au plus un responsable (RG10) ; vide = tâche libre
            $table->foreignId('responsable_id')->nullable()->constrained('utilisateurs')->nullOnDelete();

            $table->string('titre', 120);
            $table->text('description')->nullable();
            $table->dateTime('echeance')->nullable();
            $table->enum('priorite', ['basse', 'normale', 'haute'])->default('normale');
            $table->enum('statut', ['a_faire', 'en_cours', 'terminee', 'annulee'])->default('a_faire');
            $table->timestamps();
        });

        // Modèles de listes de tâches proposés selon la catégorie (TAC-05)
        Schema::create('modeles_taches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('categorie_id')->constrained('categories')->cascadeOnDelete();
            $table->string('titre', 120);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('modeles_taches');
        Schema::dropIfExists('taches');
    }
};
