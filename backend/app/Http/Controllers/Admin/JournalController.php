<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Journal;
use Illuminate\Http\JsonResponse;

// ADM-04 : consulter le journal des actions sensibles (les 200 dernières)
class JournalController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $lignes = Journal::with('utilisateur:id,prenom,nom,role')->latest('id')->limit(200)->get();

        return response()->json($lignes->map(fn ($ligne) => [
            'id' => $ligne->id,
            'action' => $ligne->action,
            'objet' => $ligne->objet,
            'date' => $ligne->created_at->toIso8601String(),
            'par' => $ligne->utilisateur,
        ]));
    }
}
