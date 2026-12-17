<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
  Notifications (NOT et AUT-06) : trois tables du MLD.
  - types_notification       : TYPE_NOTIFICATION (invitation, rappel la veille, mention...)
      essentiel  : l'e-mail part toujours (on ne peut pas s'en désinscrire, NOT-03)
      avec_email : ce type a un e-mail (sinon : seulement dans l'application)
  - notifications            : NOTIFICATION (le centre de notifications, NOT-01)
  - preferences_notification : PREFERER (AUT-06 : par type, e-mail oui/non, application oui/non)
      Une ligne n'existe que si la personne a changé quelque chose : sans ligne, tout est activé.
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('types_notification', function (Blueprint $table) {
            $table->id();
            $table->string('code', 30)->unique();
            $table->string('libelle', 100);
            $table->boolean('essentiel')->default(false);
            $table->boolean('avec_email')->default(true);
        });

        DB::table('types_notification')->insert([
            ['code' => 'invitation', 'libelle' => 'Une invitation à un événement', 'essentiel' => true, 'avec_email' => true],
            ['code' => 'modification', 'libelle' => 'Un changement de date ou de lieu', 'essentiel' => true, 'avec_email' => true],
            ['code' => 'annulation', 'libelle' => 'Un événement annulé', 'essentiel' => true, 'avec_email' => true],
            ['code' => 'place_liberee', 'libelle' => 'Une place libérée pour vous (liste d\'attente)', 'essentiel' => true, 'avec_email' => true],
            ['code' => 'relance', 'libelle' => 'Une relance quand vous n\'avez pas répondu', 'essentiel' => false, 'avec_email' => true],
            ['code' => 'rappel_veille', 'libelle' => 'Le rappel la veille de l\'événement', 'essentiel' => false, 'avec_email' => true],
            ['code' => 'rappel_tache', 'libelle' => 'Le rappel d\'une tâche à faire', 'essentiel' => false, 'avec_email' => true],
            ['code' => 'mention', 'libelle' => 'Quelqu\'un vous cite dans un message', 'essentiel' => false, 'avec_email' => true],
            ['code' => 'resume', 'libelle' => 'Le résumé après l\'événement, avec l\'album', 'essentiel' => false, 'avec_email' => true],
            ['code' => 'reponse', 'libelle' => 'Les réponses de vos invités', 'essentiel' => false, 'avec_email' => false],
        ]);

        Schema::create('notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('utilisateur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->foreignId('type_notification_id')->constrained('types_notification');
            $table->foreignId('evenement_id')->nullable()->constrained('evenements')->cascadeOnDelete();
            $table->string('contenu', 255);
            $table->boolean('lue')->default(false);
            $table->timestamp('created_at')->useCurrent(); // date_creation

            $table->index(['utilisateur_id', 'lue']);
        });

        Schema::create('preferences_notification', function (Blueprint $table) {
            $table->foreignId('utilisateur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->foreignId('type_notification_id')->constrained('types_notification')->cascadeOnDelete();
            $table->boolean('par_email')->default(true);
            $table->boolean('dans_app')->default(true);
            $table->primary(['utilisateur_id', 'type_notification_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('preferences_notification');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('types_notification');
    }
};
