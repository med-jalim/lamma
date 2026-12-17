<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
  Album et modération (MED) : trois tables du MLD.
  - medias       : MEDIA (une photo ou une vidéo d'un événement, rangée dans Cloudflare R2)
  - media_likes  : AIMER (qui aime quel média)
  - signalements : SIGNALEMENT (un contenu signalé, traité plus tard par un administrateur)
  Un signalement vise un seul contenu : un média ou un événement
  (la colonne du commentaire arrivera avec le module COM).
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('medias', function (Blueprint $table) {
            $table->id();
            $table->foreignId('evenement_id')->constrained('evenements')->cascadeOnDelete();
            $table->foreignId('auteur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->enum('type', ['photo', 'video']);
            $table->text('fichier');                 // adresse du fichier dans R2
            $table->text('miniature')->nullable();   // adresse de la miniature (photos seulement)
            $table->unsignedBigInteger('taille');    // en octets
            $table->string('format', 10);            // jpg, png, webp, mp4 ou mov
            $table->enum('statut', ['publie', 'masque'])->default('publie'); // masqué après un signalement accepté
            $table->timestamps();                    // created_at = date d'ajout

            $table->index(['evenement_id', 'statut']);
        });

        Schema::create('media_likes', function (Blueprint $table) {
            $table->foreignId('utilisateur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->foreignId('media_id')->constrained('medias')->cascadeOnDelete();
            $table->timestamp('created_at')->useCurrent(); // date du « j'aime »
            $table->primary(['utilisateur_id', 'media_id']); // on n'aime qu'une fois
        });

        Schema::create('signalements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('auteur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->foreignId('moderateur_id')->nullable()->constrained('utilisateurs')->nullOnDelete();
            $table->foreignId('media_id')->nullable()->constrained('medias')->cascadeOnDelete();
            $table->foreignId('evenement_id')->nullable()->constrained('evenements')->cascadeOnDelete();
            $table->string('motif', 500);
            $table->enum('statut', ['ouvert', 'traite', 'rejete'])->default('ouvert');
            $table->string('decision', 500)->nullable();
            $table->timestamp('date_traitement')->nullable();
            $table->timestamps(); // created_at = date du signalement
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('signalements');
        Schema::dropIfExists('media_likes');
        Schema::dropIfExists('medias');
    }
};
