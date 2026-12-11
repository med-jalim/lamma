<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
  Table UTILISATEUR du MLD.
  Les colonnes password, email_verified_at et remember_token gardent les noms
  attendus par Laravel pour la connexion et la vérification de l'e-mail.
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('utilisateurs', function (Blueprint $table) {
            $table->id();
            $table->string('nom', 60);
            $table->string('prenom', 60);
            $table->string('email')->unique();
            $table->string('password');                        // mot de passe haché
            $table->string('photo')->nullable();
            $table->text('bio')->nullable();
            $table->string('telephone', 20)->nullable();
            $table->string('fuseau', 50)->default('Africa/Casablanca');
            $table->string('langue', 2)->default('fr');
            $table->enum('role', ['utilisateur', 'admin'])->default('utilisateur');
            $table->enum('statut_compte', ['actif', 'suspendu', 'supprime'])->default('actif');
            $table->timestamp('email_verified_at')->nullable(); // vide = adresse non vérifiée
            $table->rememberToken();                            // option « Se souvenir de moi »
            $table->timestamps();                               // created_at = date de création
        });

        // Liens de réinitialisation du mot de passe (table standard de Laravel)
        Schema::create('password_reset_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('password_reset_tokens');
        Schema::dropIfExists('utilisateurs');
    }
};
