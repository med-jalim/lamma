<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
  Administration (ADM) :
  - journal         : JOURNAL du MLD (ADM-04) : qui a fait quelle action sensible, sur quoi, et quand
  - emails_envoyes  : table technique pour ADM-03 (« e-mails envoyés ») ; on garde seulement le sujet
                      et la date, jamais l'adresse du destinataire (pas de donnée personnelle inutile)
  Les signalements (ADM-02) utilisent la table signalements, déjà créée avec l'album.
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('journal', function (Blueprint $table) {
            $table->id();
            $table->foreignId('utilisateur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->string('action', 50);   // par exemple « compte_suspendu »
            $table->string('objet', 255);   // par exemple « Compte de Karim Test (karim@test.ma) »
            $table->timestamp('created_at')->useCurrent()->index(); // date_action
        });

        Schema::create('emails_envoyes', function (Blueprint $table) {
            $table->id();
            $table->string('sujet', 255);
            $table->timestamp('created_at')->useCurrent()->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('emails_envoyes');
        Schema::dropIfExists('journal');
    }
};
