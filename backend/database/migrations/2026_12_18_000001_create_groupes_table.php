<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
  Groupes de proches (GRP) : trois tables du MLD.
  - groupes          : entité GROUPE (nom, description, image, jeton du lien pour rejoindre)
  - groupe_membres   : association APPARTENIR (qui est dans quel groupe, avec quel rôle)
  - evenement_groupe : association INVITER_GROUPE (quel groupe a été invité à quel événement)
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('groupes', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 80);
            $table->string('description', 500)->nullable();
            $table->text('image')->nullable(); // adresse de l'image dans Cloudflare R2
            $table->string('jeton_lien', 64)->unique(); // le lien secret pour rejoindre le groupe
            $table->timestamps(); // created_at = date_creation
        });

        Schema::create('groupe_membres', function (Blueprint $table) {
            $table->foreignId('groupe_id')->constrained('groupes')->cascadeOnDelete();
            $table->foreignId('utilisateur_id')->constrained('utilisateurs')->cascadeOnDelete();
            $table->enum('role', ['admin', 'membre'])->default('membre');
            $table->timestamps(); // created_at = date_adhesion

            // Clé primaire composée : on n'est qu'une fois dans le même groupe
            $table->primary(['groupe_id', 'utilisateur_id']);
        });

        Schema::create('evenement_groupe', function (Blueprint $table) {
            $table->foreignId('evenement_id')->constrained('evenements')->cascadeOnDelete();
            $table->foreignId('groupe_id')->constrained('groupes')->cascadeOnDelete();
            $table->timestamps(); // created_at = date_invitation

            $table->primary(['evenement_id', 'groupe_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('evenement_groupe');
        Schema::dropIfExists('groupe_membres');
        Schema::dropIfExists('groupes');
    }
};
