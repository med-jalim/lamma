<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
  Échanges (COM) : deux tables du MLD, et la colonne du commentaire dans SIGNALEMENT.
  - commentaires : COMMENTAIRE (sur l'événement, ou sur un média de l'album si media_id est rempli ;
                   une réponse a un parent_id, et on ne répond qu'à un commentaire principal : un seul niveau)
  - mentions     : MENTIONNER (les personnes citées avec @ dans un commentaire)
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('commentaires', function (Blueprint $table) {
            $table->id();
            $table->foreignId('evenement_id')->constrained('evenements')->cascadeOnDelete();
            $table->foreignId('auteur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->foreignId('media_id')->nullable()->constrained('medias')->cascadeOnDelete();
            $table->foreignId('parent_id')->nullable()->constrained('commentaires')->cascadeOnDelete();
            $table->text('contenu');
            $table->boolean('epingle')->default(false); // COM-02 : une annonce de l'organisateur, affichée en haut
            $table->enum('statut', ['publie', 'masque'])->default('publie'); // masqué après un signalement accepté
            $table->timestamps(); // created_at = date de création

            $table->index(['evenement_id', 'media_id']);
        });

        Schema::create('mentions', function (Blueprint $table) {
            $table->foreignId('commentaire_id')->constrained('commentaires')->cascadeOnDelete();
            $table->foreignId('utilisateur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->primary(['commentaire_id', 'utilisateur_id']);
        });

        // Un signalement peut maintenant viser un commentaire
        Schema::table('signalements', function (Blueprint $table) {
            $table->foreignId('commentaire_id')->nullable()->after('media_id')->constrained('commentaires')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('signalements', function (Blueprint $table) {
            $table->dropConstrainedForeignId('commentaire_id');
        });
        Schema::dropIfExists('mentions');
        Schema::dropIfExists('commentaires');
    }
};
