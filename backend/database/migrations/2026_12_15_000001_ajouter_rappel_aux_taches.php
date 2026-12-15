<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// TAC-04 : on note quand le rappel d'une tâche a été envoyé, pour ne jamais l'envoyer deux fois
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('taches', function (Blueprint $table) {
            $table->dateTime('date_rappel')->nullable()->after('statut');
        });
    }

    public function down(): void
    {
        Schema::table('taches', function (Blueprint $table) {
            $table->dropColumn('date_rappel');
        });
    }
};
