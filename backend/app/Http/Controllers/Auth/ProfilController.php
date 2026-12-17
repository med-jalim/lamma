<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Comptes\PhotoRequest;
use App\Http\Requests\Comptes\ProfilRequest;
use App\Support\Fichiers;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/*
  Le profil de l'utilisateur connecté :
  - AUT-05 : modifier ses informations et sa photo
  - AUT-07 : télécharger ses données personnelles
  - AUT-08 : supprimer son compte (ses contenus restent, mais anonymisés)
*/
class ProfilController extends Controller
{
    // AUT-05 : enregistrer le nom, le prénom, la bio, le téléphone, le fuseau et la langue
    public function update(ProfilRequest $request): JsonResponse
    {
        $utilisateur = $request->user();
        $utilisateur->update($request->validated());

        return response()->json($utilisateur);
    }

    // AUT-05 : la photo est rangée dans Cloudflare R2 ; la base garde seulement son adresse
    public function changerPhoto(PhotoRequest $request): JsonResponse
    {
        $utilisateur = $request->user();
        $anciennePhoto = $utilisateur->photo;

        $utilisateur->update(['photo' => Fichiers::envoyer($request->file('photo'), 'photos')]);
        Fichiers::supprimer($anciennePhoto); // l'ancienne photo ne sert plus

        return response()->json($utilisateur);
    }

    public function retirerPhoto(Request $request): JsonResponse
    {
        $utilisateur = $request->user();
        Fichiers::supprimer($utilisateur->photo);
        $utilisateur->update(['photo' => null]);

        return response()->json($utilisateur);
    }

    // AUT-07 : toutes les données de la personne, dans un fichier JSON à télécharger
    public function exporter(Request $request): JsonResponse
    {
        $utilisateur = $request->user();

        $donnees = [
            'exporte_le' => now()->format('Y-m-d H:i'),
            'profil' => $utilisateur->only(['nom', 'prenom', 'email', 'bio', 'telephone', 'fuseau', 'langue', 'created_at']),
            'evenements_organises' => $utilisateur->evenementsOrganises()->get()
                ->map(fn ($e) => $e->only(['titre', 'description', 'date_debut', 'date_fin', 'lieu_nom', 'lieu_adresse', 'statut'])),
            'invitations_recues' => $utilisateur->invitations()->with('evenement')->get()
                ->map(fn ($i) => [
                    'evenement' => $i->evenement->titre,
                    'reponse' => $i->statut,
                    'accompagnants' => $i->nb_accompagnants,
                    'regime' => $i->regime,
                ]),
            'taches' => $utilisateur->taches()->with('evenement')->get()
                ->map(fn ($t) => ['evenement' => $t->evenement->titre, 'tache' => $t->titre, 'statut' => $t->statut]),
        ];

        // « attachment » : le navigateur enregistre le fichier au lieu de l'afficher
        return response()->json($donnees, 200, [
            'Content-Disposition' => 'attachment; filename="mes-donnees-lamma.json"',
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    }

    /*
      AUT-08 : supprimer son compte.
      On ne supprime pas la ligne : les événements passés, les tâches et les réponses restent utiles aux autres.
      On efface donc tout ce qui permet de reconnaître la personne (anonymisation).
    */
    public function supprimer(Request $request): JsonResponse
    {
        $utilisateur = $request->user();

        // Une action aussi grave demande le mot de passe actuel
        $request->validate(['password' => ['required', 'string']]);
        if (! Hash::check($request->password, $utilisateur->password)) {
            throw ValidationException::withMessages(['password' => 'Mot de passe incorrect.']);
        }

        // transaction : soit tout est fait, soit rien (pas de compte à moitié anonymisé)
        $photo = $utilisateur->photo;

        DB::transaction(function () use ($utilisateur) {
            // 1. Ses brouillons : personne d'autre ne les voit, on les supprime
            $utilisateur->evenementsOrganises()->where('statut', 'brouillon')->delete();

            // 2. Il n'est plus co-organisateur nulle part
            $utilisateur->evenementsCoOrganises()->detach();

            // 3. Ses réponses restent (les places comptées), mais sans son adresse e-mail
            foreach ($utilisateur->invitations as $invitation) {
                $invitation->forceFill(['email' => 'supprime-'.$invitation->id.'@lamma.invalid'])->save();
            }

            // 4. Le compte lui-même : plus de nom, d'e-mail, de photo ni de mot de passe utilisable
            $utilisateur->forceFill([
                'nom' => 'supprimé',
                'prenom' => 'Compte',
                'email' => 'supprime-'.$utilisateur->id.'@lamma.invalid',
                'password' => Str::random(40), // haché automatiquement : plus personne ne le connaît
                'photo' => null,
                'bio' => null,
                'telephone' => null,
                'statut_compte' => 'supprime',
            ])->save();

            // 5. Tous ses jetons de connexion ne marchent plus (sur tous ses appareils)
            $utilisateur->tokens()->delete();
        });

        // 6. Sa photo est effacée de R2 (après la transaction : seulement si tout a réussi)
        Fichiers::supprimer($photo);

        return response()->json(['message' => 'Votre compte a été supprimé.']);
    }
}
