<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\EmailEnvoye;
use App\Models\Evenement;
use App\Models\Media;
use App\Models\Signalement;
use App\Models\Utilisateur;
use Illuminate\Http\JsonResponse;

/*
  ADM-03 : les chiffres de la plateforme : inscriptions, événements, stockage utilisé, e-mails envoyés.
*/
class StatistiquesController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $comptes = Utilisateur::where('statut_compte', '!=', 'supprime');

        // Les inscriptions des 8 dernières semaines (de la plus ancienne à la plus récente), pour le petit graphique
        $parSemaine = [];
        for ($semaine = 7; $semaine >= 0; $semaine--) {
            $debut = now()->startOfWeek()->subWeeks($semaine);
            $parSemaine[] = [
                'semaine' => $debut->toDateString(),
                'inscriptions' => Utilisateur::whereBetween('created_at', [$debut, $debut->copy()->endOfWeek()])->count(),
            ];
        }

        return response()->json([
            'inscriptions' => [
                'total' => (clone $comptes)->count(),
                'trente_jours' => (clone $comptes)->where('created_at', '>=', now()->subDays(30))->count(),
                'suspendus' => Utilisateur::where('statut_compte', 'suspendu')->count(),
                'par_semaine' => $parSemaine,
            ],
            // Une seule requête : « statut => nombre », par exemple ['publie' => 12, 'brouillon' => 3]
            'evenements' => [
                'total' => Evenement::count(),
                'par_statut' => Evenement::selectRaw('statut, count(*) as nombre')->groupBy('statut')->pluck('nombre', 'statut'),
            ],
            'stockage' => [
                'octets' => (int) Media::sum('taille'),
                'fichiers' => Media::count(),
            ],
            'emails' => [
                'total' => EmailEnvoye::count(),
                'trente_jours' => EmailEnvoye::where('created_at', '>=', now()->subDays(30))->count(),
            ],
            'signalements_ouverts' => Signalement::where('statut', 'ouvert')->count(),
        ]);
    }
}
