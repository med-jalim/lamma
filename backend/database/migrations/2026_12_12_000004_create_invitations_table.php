<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
  Table INVITATION du MLD. Elle porte aussi la participation :
  la réponse, les accompagnants et le régime alimentaire.
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('invitations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('evenement_id')->constrained('evenements')->cascadeOnDelete();

            // Vide si l'invité n'a pas de compte (RECEVOIR en 0,1)
            $table->foreignId('utilisateur_id')->nullable()->constrained('utilisateurs')->nullOnDelete();

            $table->string('email');
            $table->string('jeton', 64)->unique(); // lien personnel pour répondre sans compte
            $table->enum('statut', ['sans_reponse', 'confirmee', 'liste_attente', 'peut_etre', 'declinee'])
                  ->default('sans_reponse');
            $table->unsignedTinyInteger('nb_accompagnants')->default(0);
            $table->string('regime')->nullable(); // régime alimentaire ou allergies
            $table->dateTime('date_envoi')->nullable();
            $table->dateTime('date_reponse')->nullable(); // sert aussi à l'ordre de la liste d'attente
            $table->dateTime('date_relance')->nullable();
            $table->timestamps();

            // C5 : une adresse n'est invitée qu'une fois par événement
            $table->unique(['evenement_id', 'email']);
            // Pour compter rapidement les confirmés d'un événement
            $table->index(['evenement_id', 'statut']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('invitations');
    }
};
