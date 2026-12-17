<?php

namespace App\Http\Controllers\Evenements;

use App\Http\Controllers\Controller;
use App\Models\Evenement;
use App\Support\Fichiers;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/*
  EVT-10 : dupliquer un événement, ou le répéter (chaque semaine, mois ou année).
  - frequence « aucune » : une seule copie, aux mêmes dates, avec « (copie) » dans le titre
  - frequence « semaine », « mois » ou « annee » : « nombre » copies, chacune décalée d'une période de plus
  Chaque copie est un BROUILLON : l'organisateur la relit puis la publie.
  On copie les informations et les tâches ; pas les invités ni leurs réponses (chaque date a les siennes).
*/
class DuplicationController extends Controller
{
    public function store(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('update', $evenement);

        $donnees = $request->validate([
            'frequence' => ['required', 'in:aucune,semaine,mois,annee'],
            'nombre' => ['required_unless:frequence,aucune', 'integer', 'min:1', 'max:12'],
        ]);
        $frequence = $donnees['frequence'];

        // Répéter n'a de sens que si l'événement a une date
        if ($frequence !== 'aucune' && $evenement->date_debut === null) {
            abort(422, 'Choisissez d\'abord une date pour pouvoir répéter cet événement.');
        }

        $nombre = $frequence === 'aucune' ? 1 : (int) $donnees['nombre'];

        // transaction : soit toutes les copies sont créées, soit aucune
        $copies = DB::transaction(function () use ($request, $evenement, $frequence, $nombre) {
            $copies = [];
            for ($numero = 1; $numero <= $nombre; $numero++) {
                $copies[] = $this->copier($evenement, $request->user()->id, $frequence, $numero);
            }

            // On retient la fréquence sur l'original (colonne « recurrence » du MLD)
            if ($frequence !== 'aucune') {
                $evenement->update(['recurrence' => $frequence]);
            }

            return $copies;
        });

        return response()->json([
            'message' => $nombre === 1 ? 'Copie créée en brouillon.' : $nombre.' brouillons créés.',
            'ids' => collect($copies)->pluck('id'),
        ], 201);
    }

    // Crée une copie ; $numero = combien de périodes on ajoute (1 = la semaine suivante, 2 = celle d'après...)
    private function copier(Evenement $original, int $organisateurId, string $frequence, int $numero): Evenement
    {
        // replicate() copie toutes les colonnes, sauf celles qu'on lui indique
        $copie = $original->replicate(['statut', 'jeton_public', 'motif_annulation', 'recurrence']);
        $copie->organisateur_id = $organisateurId;
        $copie->statut = 'brouillon';
        $copie->recurrence = 'aucune';
        $copie->date_debut = $this->decaler($original->date_debut, $frequence, $numero);
        $copie->date_fin = $this->decaler($original->date_fin, $frequence, $numero);
        // Chaque copie a son propre fichier de couverture : retirer celle d'une copie ne touche pas les autres
        $copie->couverture = Fichiers::copier($original->couverture, 'couvertures');
        if ($frequence === 'aucune') {
            $copie->titre = mb_substr($original->titre.' (copie)', 0, 120); // le titre fait 120 caractères au plus
        }
        $copie->save();

        // Les tâches : remises « à faire », sans responsable, avec l'échéance décalée comme l'événement
        foreach ($original->taches as $tache) {
            $copie->taches()->create([
                'titre' => $tache->titre,
                'description' => $tache->description,
                'priorite' => $tache->priorite,
                'echeance' => $this->decaler($tache->echeance, $frequence, $numero),
                'statut' => 'a_faire',
            ]);
        }

        return $copie;
    }

    /*
      Décale une date de $numero périodes.
      addMonthsNoOverflow : le 31 janvier + 1 mois donne le 28 février (et pas le 3 mars).
    */
    private function decaler(?Carbon $date, string $frequence, int $numero): ?Carbon
    {
        if ($date === null) {
            return null;
        }

        return match ($frequence) {
            'semaine' => $date->copy()->addWeeks($numero),
            'mois' => $date->copy()->addMonthsNoOverflow($numero),
            'annee' => $date->copy()->addYearsNoOverflow($numero),
            default => $date->copy(),
        };
    }
}
