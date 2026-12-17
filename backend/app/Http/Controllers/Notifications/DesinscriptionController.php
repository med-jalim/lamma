<?php

namespace App\Http\Controllers\Notifications;

use App\Http\Controllers\Controller;
use App\Models\TypeNotification;
use App\Models\Utilisateur;
use Illuminate\Http\Request;

/*
  NOT-03 : la désinscription en un clic, depuis le lien en bas d'un e-mail non essentiel.
  Le lien est signé (middleware « signed ») : personne ne peut le fabriquer pour quelqu'un d'autre.
  - GET  : la personne clique dans l'e-mail → on coupe l'e-mail et on affiche une petite page
  - POST : le bouton « Se désabonner » de Gmail ou d'Outlook (en-tête List-Unsubscribe-Post)
  Les notifications dans l'application ne changent pas.
*/
class DesinscriptionController extends Controller
{
    public function __invoke(Request $request, Utilisateur $utilisateur, string $code)
    {
        $type = TypeNotification::where('code', $code)->where('essentiel', false)->firstOrFail();

        // On garde son choix pour l'application, on coupe seulement l'e-mail
        $dansApp = (bool) ($utilisateur->preferencesNotification()->find($type->id)?->pivot->dans_app ?? true);
        $utilisateur->preferencesNotification()->syncWithoutDetaching([$type->id => ['par_email' => false, 'dans_app' => $dansApp]]);

        if ($request->isMethod('post')) {
            return response()->noContent();
        }

        return view('desinscription', [
            'libelle' => $type->libelle,
            'lienPreferences' => config('app.frontend_url').'/profil#notifications',
        ]);
    }
}
