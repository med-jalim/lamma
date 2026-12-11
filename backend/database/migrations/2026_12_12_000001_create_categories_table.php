<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Table CATEGORIE du MLD : anniversaire, mariage, voyage...
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('libelle', 50)->unique();
            $table->string('icone', 50)->nullable(); // nom d'une icône Lucide, ex. « cake »
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('categories');
    }
};
