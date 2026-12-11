<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
  Table EVENEMENT du MLD.
  Un brouillon peut être incomplet : les dates et le lieu ne sont obligatoires
  qu'au moment de la publication (vérifié dans le code, opération O4).
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('evenements', function (Blueprint $table) {
            $table->id();

            // Clés étrangères (ORGANISER et CLASSER)
            $table->foreignId('organisateur_id')->constrained('utilisateurs')->restrictOnDelete();
            $table->foreignId('categorie_id')->constrained('categories')->restrictOnDelete();

            // Informations
            $table->string('titre', 120);
            $table->text('description')->nullable();
            $table->dateTime('date_debut')->nullable();
            $table->dateTime('date_fin')->nullable();
            $table->string('fuseau', 50)->default('Africa/Casablanca');

            // Lieu
            $table->string('lieu_nom', 120)->nullable();
            $table->string('lieu_adresse')->nullable();
            $table->string('lien_carte')->nullable();
            $table->string('couverture')->nullable(); // chemin de l'image de couverture

            // Places : capacite vide = pas de limite
            $table->unsignedInteger('capacite')->nullable();
            $table->unsignedTinyInteger('max_accompagnants')->default(0);

            // Options
            $table->enum('visibilite', ['prive', 'lien', 'groupe'])->default('prive');
            $table->enum('statut', ['brouillon', 'publie', 'en_cours', 'termine', 'annule', 'archive'])
                  ->default('brouillon');
            $table->string('jeton_public', 64)->nullable()->unique(); // créé à la publication
            $table->char('devise', 3)->default('MAD');
            $table->decimal('budget_prevu', 10, 2)->nullable();
            $table->boolean('relances_actives')->default(true);
            $table->enum('recurrence', ['aucune', 'semaine', 'mois', 'annee'])->default('aucune');
            $table->text('motif_annulation')->nullable();

            $table->timestamps();   // created_at = date_creation
            $table->softDeletes();  // deleted_at = date_suppression (suppression logique)

            // Index pour les recherches fréquentes (tableau de bord, planificateur)
            $table->index(['statut', 'date_debut']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('evenements');
    }
};
