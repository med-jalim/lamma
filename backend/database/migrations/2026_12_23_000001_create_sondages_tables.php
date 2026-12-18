<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
  Sondages (SON) : trois tables du MLD.
  - sondages        : SONDAGE (une question, un type, un vote unique ou multiple)
  - options_sondage : OPTION_SONDAGE (de 2 à 10 réponses possibles)
  - votes           : VOTER (la clé utilisateur + option interdit de voter deux fois pour la même option)
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sondages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('evenement_id')->constrained('evenements')->cascadeOnDelete();
            $table->foreignId('createur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->string('question', 200);
            $table->enum('type', ['date', 'lieu', 'menu', 'activite']);
            $table->boolean('choix_multiple')->default(false);
            $table->dateTime('date_cloture')->nullable(); // vide : l'organisateur clôture à la main
            $table->enum('statut', ['ouvert', 'clos'])->default('ouvert');
            $table->timestamps();
        });

        Schema::create('options_sondage', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sondage_id')->constrained('sondages')->cascadeOnDelete();
            $table->string('libelle', 120); // pour un sondage de type « date » : « 2027-01-10T19:00 »
        });

        Schema::create('votes', function (Blueprint $table) {
            $table->foreignId('utilisateur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->foreignId('option_id')->constrained('options_sondage')->cascadeOnDelete();
            $table->timestamp('date_vote')->useCurrent();
            $table->primary(['utilisateur_id', 'option_id']);
        });

        // Un nouveau type de notification : dans l'application seulement, sans e-mail
        DB::table('types_notification')->insert([
            'code' => 'sondage', 'libelle' => 'Un nouveau sondage', 'essentiel' => false, 'avec_email' => false,
        ]);
    }

    public function down(): void
    {
        $type = DB::table('types_notification')->where('code', 'sondage')->value('id');
        DB::table('notifications')->where('type_notification_id', $type)->delete();
        DB::table('types_notification')->where('id', $type)->delete();

        Schema::dropIfExists('votes');
        Schema::dropIfExists('options_sondage');
        Schema::dropIfExists('sondages');
    }
};
