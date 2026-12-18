<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
  EVT-02 : un événement peut être « réservé à un groupe ».
  groupe_id dit à quel groupe. Il est vide pour un événement privé ou sur lien.
  À ne pas confondre avec la table evenement_groupe : les groupes à qui on a envoyé des invitations (GRP-03).
*/
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('evenements', function (Blueprint $table) {
            // nullOnDelete : si le groupe est supprimé, l'événement reste (sans groupe)
            $table->foreignId('groupe_id')->nullable()->constrained('groupes')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('evenements', function (Blueprint $table) {
            $table->dropConstrainedForeignId('groupe_id');
        });
    }
};
