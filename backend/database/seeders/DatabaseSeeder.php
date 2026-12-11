<?php

namespace Database\Seeders;

use App\Models\Utilisateur;
use Illuminate\Database\Seeder;

// Données de démonstration : lancées avec « php artisan db:seed »
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(CategorieSeeder::class);

        // Compte de test déjà vérifié (mot de passe : Lamma2026)
        $test = Utilisateur::firstOrCreate(
            ['email' => 'test@lamma.ma'],
            ['nom' => 'Test', 'prenom' => 'Compte', 'password' => 'Lamma2026'],
        );
        $test->email_verified_at = now();
        $test->save();
    }
}
