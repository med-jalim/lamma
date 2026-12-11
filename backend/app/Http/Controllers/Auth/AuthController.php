<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ConnexionRequest;
use App\Http\Requests\Auth\InscriptionRequest;
use App\Models\Utilisateur;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/*
  Inscription, connexion et déconnexion (AUT-01 et AUT-03).
  La connexion renvoie un jeton Sanctum que React envoie ensuite à chaque requête.
*/
class AuthController extends Controller
{
    // AUT-01 : créer un compte non vérifié, puis envoyer le lien de vérification (opération O1)
    public function inscription(InscriptionRequest $request): JsonResponse
    {
        // validated() ne contient que les champs contrôlés par InscriptionRequest
        $utilisateur = Utilisateur::create($request->validated());

        $utilisateur->sendEmailVerificationNotification();

        return response()->json([
            'message' => 'Compte créé. Un lien de vérification a été envoyé à votre adresse e-mail.',
        ], 201);
    }

    // AUT-03 : vérifier l'e-mail et le mot de passe, puis créer un jeton
    public function connexion(ConnexionRequest $request): JsonResponse
    {
        $utilisateur = Utilisateur::where('email', $request->email)->first();

        // Même message si l'e-mail ou le mot de passe est faux :
        // on ne révèle pas quelles adresses ont un compte.
        if (! $utilisateur || ! Hash::check($request->password, $utilisateur->password)) {
            throw ValidationException::withMessages([
                'email' => 'E-mail ou mot de passe incorrect.',
            ]);
        }

        if ($utilisateur->statut_compte !== 'actif') {
            return response()->json(['message' => 'Ce compte est suspendu.'], 403);
        }

        if (! $utilisateur->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Vérifiez d\'abord votre adresse e-mail grâce au lien reçu.',
                'email_non_verifie' => true, // permet à React d'afficher « Renvoyer le lien »
            ], 403);
        }

        // « Se souvenir de moi » : le jeton dure 30 jours au lieu d'un jour
        $duree = $request->boolean('se_souvenir') ? now()->addDays(30) : now()->addDay();
        $jeton = $utilisateur->createToken('lamma', ['*'], $duree);

        return response()->json([
            'utilisateur' => $utilisateur,
            'token' => $jeton->plainTextToken,
        ]);
    }

    // Renvoie l'utilisateur connecté (React l'appelle au chargement de la page)
    public function moi(Request $request): JsonResponse
    {
        return response()->json($request->user());
    }

    // AUT-03 : supprimer le jeton utilisé ; il ne fonctionne plus jamais
    public function deconnexion(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Vous êtes déconnecté.']);
    }
}
