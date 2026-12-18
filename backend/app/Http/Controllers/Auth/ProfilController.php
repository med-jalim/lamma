<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Comptes\PhotoRequest;
use App\Http\Requests\Comptes\ProfilRequest;
use App\Models\Journal;
use App\Support\Fichiers;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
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
        Journal::noter($utilisateur, 'donnees_exportees', 'Export de ses données personnelles (AUT-07)');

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
            'votes' => $utilisateur->votes()->with('sondage.evenement')->get()
                ->map(fn ($o) => ['evenement' => $o->sondage->evenement->titre, 'question' => $o->sondage->question, 'choix' => $o->libelle]),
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

        // ADM-04 : on garde la trace avant d'effacer le nom et l'e-mail
        Journal::noter($utilisateur, 'compte_supprime', 'Suppression par la personne elle-même : '.$utilisateur->prenom.' '.$utilisateur->nom.' ('.$utilisateur->email.')');
        $utilisateur->anonymiser();

        return response()->json(['message' => 'Votre compte a été supprimé.']);
    }
}
