<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\EmailRequest;
use App\Models\Utilisateur;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;

/*
  Vérification de l'adresse e-mail (AUT-02, opération O2).
  Le lien reçu par e-mail est une URL signée : Laravel y ajoute une signature
  et une date d'expiration (24 h), impossibles à modifier sans casser la signature.
*/
class VerificationEmailController extends Controller
{
    // Clic sur le lien de l'e-mail : on vérifie puis on renvoie vers la page de connexion de React
    public function verifier(Request $request, int $id, string $hash): RedirectResponse
    {
        $utilisateur = Utilisateur::findOrFail($id);
        $pageConnexion = config('app.frontend_url').'/connexion?verification=';

        // Lien modifié ou qui ne correspond pas à cette adresse e-mail
        $hashAttendu = sha1($utilisateur->getEmailForVerification());
        if (! URL::hasCorrectSignature($request) || ! hash_equals($hashAttendu, $hash)) {
            return redirect($pageConnexion.'invalide');
        }

        if ($utilisateur->hasVerifiedEmail()) {
            return redirect($pageConnexion.'deja_faite');
        }

        // Lien expiré (plus de 24 h) : on envoie automatiquement un nouveau lien (MCT O2)
        if (! URL::signatureHasNotExpired($request)) {
            $utilisateur->sendEmailVerificationNotification();

            return redirect($pageConnexion.'expiree');
        }

        $utilisateur->markEmailAsVerified(); // remplit email_verified_at : le compte devient actif

        return redirect($pageConnexion.'reussie');
    }

    // Bouton « Renvoyer le lien » de la page de connexion
    public function renvoyer(EmailRequest $request): JsonResponse
    {
        $utilisateur = Utilisateur::where('email', $request->email)->first();

        if ($utilisateur && ! $utilisateur->hasVerifiedEmail()) {
            $utilisateur->sendEmailVerificationNotification();
        }

        // Réponse identique dans tous les cas : on ne révèle pas si l'adresse existe
        return response()->json([
            'message' => 'Si un compte non vérifié existe pour cette adresse, un nouveau lien a été envoyé.',
        ]);
    }
}
