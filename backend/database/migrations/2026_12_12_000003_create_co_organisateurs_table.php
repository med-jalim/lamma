<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Association CO_ORGANISER du MLD : un utilisateur aide à organiser un événement
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('co_organisateurs', function (Blueprint $table) {
            $table->foreignId('evenement_id')->constrained('evenements')->cascadeOnDelete();
            $table->foreignId('utilisateur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->timestamps(); // created_at = date_ajout

            // Clé primaire composée : une personne n'est ajoutée qu'une fois par événement
            $table->primary(['evenement_id', 'utilisateur_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('co_organisateurs');
    }
};
