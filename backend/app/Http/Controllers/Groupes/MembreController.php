<?php

namespace App\Http\Controllers\Groupes;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\EmailRequest;
use App\Models\Groupe;
use App\Models\Utilisateur;
use App\Notifications\InvitationGroupe;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/*
  Les membres d'un groupe (GRP-02, GRP-04) : ajouter par e-mail ou par lien,
  changer le rôle, retirer un membre, quitter le groupe.
*/
class MembreController extends Controller
{
    // GRP-02 : ajouter quelqu'un par son e-mail
    // - s'il a un compte Lamma : il entre tout de suite dans le groupe
    // - sinon : il reçoit un e-mail avec le lien du groupe, qu'il ouvrira après avoir créé son compte
    public function store(EmailRequest $request, Groupe $groupe): JsonResponse
    {
        Gate::authorize('update', $groupe);

        $email = Str::lower(trim($request->email));
        $personne = Utilisateur::where('email', $email)->first();

        if (! $personne || ! $personne->hasVerifiedEmail()) {
            Notification::route('mail', $email)->notify(new InvitationGroupe($groupe, $request->user()));

            return response()->json(['message' => 'Pas encore de compte Lamma : un e-mail avec le lien du groupe a été envoyé à '.$email.'.']);
        }
        if ($groupe->aPourMembre($personne)) {
            throw ValidationException::withMessages(['email' => $personne->prenom.' fait déjà partie du groupe.']);
        }

        $groupe->membres()->attach($personne->id, ['role' => 'membre']);

        return response()->json(['message' => $personne->prenom.' a rejoint le groupe.'], 201);
    }

    // GRP-02 : donner ou retirer le rôle d'administrateur
    public function changerRole(Request $request, Groupe $groupe, Utilisateur $utilisateur): JsonResponse
    {
        Gate::authorize('update', $groupe);
        $request->validate(['role' => ['required', 'in:admin,membre']]);
        abort_unless($groupe->aPourMembre($utilisateur), 404);

        // Un groupe garde toujours au moins un administrateur
        if ($request->role === 'membre' && $this->nombreAdmins($groupe) === 1 && $groupe->aPourAdmin($utilisateur)) {
            abort(422, 'Le groupe doit garder au moins un administrateur.');
        }

        $groupe->membres()->updateExistingPivot($utilisateur->id, ['role' => $request->role]);

        $message = $request->role === 'admin' ? $utilisateur->prenom.' est maintenant administrateur.' : $utilisateur->prenom.' est maintenant membre.';

        return response()->json(['message' => $message]);
    }

    // GRP-04 : retirer un membre (pour partir soi-même, on utilise « quitter »)
    public function destroy(Request $request, Groupe $groupe, Utilisateur $utilisateur): JsonResponse
    {
        Gate::authorize('update', $groupe);
        abort_if($utilisateur->is($request->user()), 422, 'Pour partir vous-même, utilisez « Quitter le groupe ».');

        $groupe->membres()->detach($utilisateur->id);

        return response()->json(['message' => $utilisateur->prenom.' a été retiré du groupe.']);
    }

    // GRP-04 : quitter un groupe
    public function quitter(Request $request, Groupe $groupe): JsonResponse
    {
        Gate::authorize('view', $groupe);
        $moi = $request->user();

        $groupeSupprime = DB::transaction(function () use ($groupe, $moi) {
            $etaisSeulAdmin = $groupe->aPourAdmin($moi) && $this->nombreAdmins($groupe) === 1;
            $groupe->membres()->detach($moi->id);

            // Plus personne : le groupe n'a plus de raison d'exister
            if ($groupe->membres()->doesntExist()) {
                $groupe->delete();

                return true;
            }

            // Le dernier admin part : le membre le plus ancien prend le relais
            if ($etaisSeulAdmin) {
                $plusAncien = $groupe->membres()->orderBy('groupe_membres.created_at')->first();
                $groupe->membres()->updateExistingPivot($plusAncien->id, ['role' => 'admin']);
            }

            return false;
        });

        return response()->json(['message' => $groupeSupprime ? 'Vous étiez le dernier membre : le groupe a été supprimé.' : 'Vous avez quitté le groupe.']);
    }

    // GRP-02 : avant de rejoindre par le lien, on montre à quoi ressemble le groupe
    public function apercu(Request $request, string $jeton): JsonResponse
    {
        $groupe = Groupe::where('jeton_lien', $jeton)->withCount('membres')->firstOrFail();

        return response()->json([
            'id' => $groupe->id,
            'nom' => $groupe->nom,
            'description' => $groupe->description,
            'image' => $groupe->image,
            'nb_membres' => $groupe->membres_count,
            'deja_membre' => $groupe->aPourMembre($request->user()),
        ]);
    }

    // GRP-02 : rejoindre un groupe grâce à son lien
    public function rejoindre(Request $request, string $jeton): JsonResponse
    {
        $groupe = Groupe::where('jeton_lien', $jeton)->firstOrFail();

        // syncWithoutDetaching : rien ne change si on est déjà membre
        $groupe->membres()->syncWithoutDetaching([$request->user()->id => ['role' => 'membre']]);

        return response()->json(['message' => 'Bienvenue dans « '.$groupe->nom.' » !', 'id' => $groupe->id]);
    }

    private function nombreAdmins(Groupe $groupe): int
    {
        return $groupe->membres()->wherePivot('role', 'admin')->count();
    }
}
