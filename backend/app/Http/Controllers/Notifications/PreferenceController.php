<?php

namespace App\Http\Controllers\Notifications;

use App\Http\Controllers\Controller;
use App\Models\TypeNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/*
  AUT-06 : les préférences de notification, par type et par canal (e-mail ou application).
  Un e-mail essentiel (invitation, annulation...) ne peut pas être coupé : on le dit dans la réponse.
*/
class PreferenceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $choix = $request->user()->preferencesNotification()->get()->keyBy('id');

        return response()->json(TypeNotification::orderBy('id')->get()->map(fn ($type) => [
            'code' => $type->code,
            'libelle' => $type->libelle,
            'essentiel' => $type->essentiel,
            'avec_email' => $type->avec_email,
            // sans ligne enregistrée, tout est activé
            'par_email' => $type->essentiel || (bool) ($choix[$type->id]->pivot->par_email ?? true),
            'dans_app' => (bool) ($choix[$type->id]->pivot->dans_app ?? true),
        ]));
    }

    // Changer un type : { par_email: true|false, dans_app: true|false }
    public function update(Request $request, TypeNotification $type): JsonResponse
    {
        $valeurs = $request->validate([
            'par_email' => ['required', 'boolean'],
            'dans_app' => ['required', 'boolean'],
        ]);

        // On ne coupe pas un e-mail essentiel, ni un e-mail qui n'existe pas
        if ($type->essentiel || ! $type->avec_email) {
            $valeurs['par_email'] = $type->essentiel;
        }

        // syncWithoutDetaching : crée la ligne si elle n'existe pas, sinon la met à jour
        $request->user()->preferencesNotification()->syncWithoutDetaching([$type->id => $valeurs]);

        return response()->json(['message' => 'Préférence enregistrée.']);
    }
}
