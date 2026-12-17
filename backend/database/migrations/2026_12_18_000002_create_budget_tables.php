<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
  Budget partagé (BUD) : quatre tables de la vue B du MLD.
  - categories_depense   : CATEGORIE_DEPENSE (Courses, Boissons, Décoration...)
  - depenses             : DEPENSE (qui a payé quoi, combien, quand)
  - depense_participants : PARTAGER (les personnes concernées par une dépense ; elle est partagée à parts égales)
  - remboursements       : REMBOURSEMENT (qui a rendu combien à qui)
  Les montants sont des decimal(10,2) : jamais de float pour de l'argent (pas d'erreur d'arrondi).
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories_depense', function (Blueprint $table) {
            $table->id();
            $table->string('libelle', 60)->unique();
            $table->string('icone', 40); // le nom d'une icône lucide, comme pour les catégories d'événement
        });

        // Les catégories de départ
        DB::table('categories_depense')->insert([
            ['libelle' => 'Courses', 'icone' => 'shopping-basket'],
            ['libelle' => 'Boissons', 'icone' => 'cup-soda'],
            ['libelle' => 'Décoration', 'icone' => 'sparkles'],
            ['libelle' => 'Location', 'icone' => 'key-round'],
            ['libelle' => 'Transport', 'icone' => 'car'],
            ['libelle' => 'Cadeaux', 'icone' => 'gift'],
            ['libelle' => 'Autre', 'icone' => 'receipt'],
        ]);

        Schema::create('depenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('evenement_id')->constrained('evenements')->cascadeOnDelete();
            $table->foreignId('payeur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->foreignId('categorie_depense_id')->constrained('categories_depense');
            $table->string('libelle', 120);
            $table->decimal('montant', 10, 2);
            $table->date('date_depense');
            $table->text('justificatif')->nullable(); // adresse du ticket dans Cloudflare R2
            $table->timestamps();
        });

        Schema::create('depense_participants', function (Blueprint $table) {
            $table->foreignId('depense_id')->constrained('depenses')->cascadeOnDelete();
            $table->foreignId('utilisateur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->primary(['depense_id', 'utilisateur_id']);
        });

        Schema::create('remboursements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('evenement_id')->constrained('evenements')->cascadeOnDelete();
            $table->foreignId('payeur_id')->constrained('utilisateurs')->cascadeOnDelete();       // celui qui rend l'argent
            $table->foreignId('beneficiaire_id')->constrained('utilisateurs')->cascadeOnDelete(); // celui qui le reçoit
            $table->decimal('montant', 10, 2);
            $table->date('date_remboursement');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('remboursements');
        Schema::dropIfExists('depense_participants');
        Schema::dropIfExists('depenses');
        Schema::dropIfExists('categories_depense');
    }
};
