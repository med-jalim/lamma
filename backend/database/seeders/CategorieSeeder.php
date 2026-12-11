<?php

namespace Database\Seeders;

use App\Models\Categorie;
use Illuminate\Database\Seeder;

// Remplit les catégories et leurs modèles de tâches (TAC-05)
class CategorieSeeder extends Seeder
{
    public function run(): void
    {
        // libellé => [icône Lucide, liste des tâches proposées]
        $categories = [
            'Anniversaire' => ['cake', ['Commander le gâteau', 'Acheter les bougies', 'Préparer la décoration', 'Choisir la musique']],
            'Mariage' => ['heart', ['Réserver la salle', 'Choisir le traiteur', 'Envoyer les faire-part', 'Réserver le photographe']],
            'Soirée' => ['party-popper', ['Préparer les boissons', 'Préparer la playlist', 'Ranger après la soirée']],
            'Sortie' => ['map-pin', ['Choisir le lieu', 'Organiser le transport']],
            'Voyage' => ['plane', ['Réserver le logement', 'Réserver le transport', 'Préparer l\'itinéraire', 'Vérifier les papiers']],
            'Repas de famille' => ['utensils', ['Préparer le plat principal', 'Apporter le dessert', 'Apporter le thé', 'Préparer la table']],
            'Autre' => ['calendar', []],
        ];

        foreach ($categories as $libelle => [$icone, $taches]) {
            // firstOrCreate : on peut relancer le seeder sans créer de doublons
            $categorie = Categorie::firstOrCreate(['libelle' => $libelle], ['icone' => $icone]);

            foreach ($taches as $titre) {
                $categorie->modelesTaches()->firstOrCreate(['titre' => $titre]);
            }
        }
    }
}
