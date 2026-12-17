<?php

namespace App\Http\Controllers\Auth;

use App\Models\Journal;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\EmailRequest;
use App\Http\Requests\Auth\ReinitialiserMotDePasseRequest;
use App\Models\Utilisateur;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;

/*
  Mot de passe oublié (AUT-04).
  On utilise le système de Laravel (Password) : il crée un jeton secret,
  l'enregistre haché dans password_reset_tokens et le rend invalide après 60 minutes.
*/
class MotDePasseController extends Controller
{
    // Étape 1 : envoyer le lien de réinitialisation par e-mail
    public function oublie(EmailRequest $request): JsonResponse
    {
        $resultat = Password::sendResetLink($request->only('email'));

        if ($resultat === Password::RESET_THROTTLED) {
            throw ValidationException::withMessages(['email' => __($resultat)]);
        }

        // Même réponse que l'adresse existe ou non (on ne révèle pas les comptes)
        return response()->json(['message' => __(Password::RESET_LINK_SENT)]);
    }

    // Étape 2 : enregistrer le nouveau mot de passe si le jeton est valide
    public function reinitialiser(ReinitialiserMotDePasseRequest $request): JsonResponse
    {
        $resultat = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (Utilisateur $utilisateur, string $nouveauMotDePasse) {
                $utilisateur->password = $nouveauMotDePasse; // haché automatiquement (cast « hashed »)
                $utilisateur->save();
                Journal::noter($utilisateur, 'mot_de_passe_reinitialise', 'Nouveau mot de passe choisi depuis le lien reçu par e-mail');

                // Sécurité : on déconnecte tous les appareils déjà connectés
                $utilisateur->tokens()->delete();
            }
        );

        if ($resultat !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => __($resultat)]);
        }

        return response()->json(['message' => __($resultat)]);
    }
}
