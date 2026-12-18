<?php

namespace App\Http\Controllers\Groupes;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groupes\GroupeRequest;
use App\Models\Groupe;
use App\Support\Fichiers;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;

/*
  Groupes de proches (GRP-01, GRP-04) : créer, voir, modifier et supprimer un groupe.
  Les membres sont gérés dans MembreController.
*/
class GroupeController extends Controller
{
    // Mes groupes, avec le nombre de membres et mon rôle dans chacun
    public function index(Request $request): JsonResponse
    {
        $groupes = $request->user()->groupes()->withCount('membres')->orderBy('nom')->get();

        return response()->json($groupes->map(fn (Groupe $groupe) => [
            'id' => $groupe->id,
            'nom' => $groupe->nom,
            'description' => $groupe->description,
            'image' => $groupe->image,
            'nb_membres' => $groupe->membres_count,
            'mon_role' => $groupe->pivot->role,
        ]));
    }

    // GRP-01 : créer un groupe. Son créateur en devient l'administrateur.
    public function store(GroupeRequest $request): JsonResponse
    {
        $groupe = DB::transaction(function () use ($request) {
            $groupe = Groupe::create($request->safe()->only(['nom', 'description']));
            $groupe->membres()->attach($request->user()->id, ['role' => 'admin']);

            return $groupe;
        });

        if ($request->hasFile('image')) {
            $groupe->image = Fichiers::envoyer($request->file('image'), 'groupes');
            $groupe->save();
        }

        return response()->json(['message' => 'Groupe créé.', 'groupe' => $this->detail($groupe, $request)], 201);
    }

    public function show(Request $request, Groupe $groupe): JsonResponse
    {
        Gate::authorize('view', $groupe);

        return response()->json($this->detail($groupe, $request));
    }

    // Modifier le nom et la description
    public function update(GroupeRequest $request, Groupe $groupe): JsonResponse
    {
        Gate::authorize('update', $groupe);

        $groupe->update($request->safe()->only(['nom', 'description']));

        return response()->json(['message' => 'Groupe modifié.', 'groupe' => $this->detail($groupe, $request)]);
    }

    // Changer l'image du groupe (l'ancienne est effacée de R2)
    public function changerImage(Request $request, Groupe $groupe): JsonResponse
    {
        Gate::authorize('update', $groupe);
        $request->validate(
            ['image' => ['required', 'image', 'mimes:jpeg,png,webp', 'max:2048']],
            ['image.*' => 'Choisissez une image JPEG, PNG ou WebP de 2 Mo au plus.'],
        );

        $ancienne = $groupe->image;
        $groupe->image = Fichiers::envoyer($request->file('image'), 'groupes');
        $groupe->save();
        Fichiers::supprimer($ancienne);

        return response()->json(['message' => 'Image changée.', 'groupe' => $this->detail($groupe, $request)]);
    }

    public function retirerImage(Request $request, Groupe $groupe): JsonResponse
    {
        Gate::authorize('update', $groupe);

        Fichiers::supprimer($groupe->image);
        $groupe->image = null;
        $groupe->save();

        return response()->json(['message' => 'Image retirée.', 'groupe' => $this->detail($groupe, $request)]);
    }

    // Un nouveau lien pour rejoindre : l'ancien ne marche plus (utile s'il a trop circulé)
    public function nouveauLien(Request $request, Groupe $groupe): JsonResponse
    {
        Gate::authorize('update', $groupe);

        $groupe->jeton_lien = Str::random(48);
        $groupe->save();

        return response()->json(['message' => 'Nouveau lien créé. L\'ancien ne fonctionne plus.', 'groupe' => $this->detail($groupe, $request)]);
    }

    // GRP-04 : supprimer le groupe. Les événements qui lui étaient réservés deviennent privés (voir le modèle Groupe).
    public function destroy(Groupe $groupe): JsonResponse
    {
        Gate::authorize('update', $groupe);

        $image = $groupe->image;
        $groupe->delete(); // les lignes de groupe_membres et evenement_groupe partent avec (cascade)
        Fichiers::supprimer($image);

        return response()->json(['message' => 'Groupe supprimé.']);
    }

    // Ce que React affiche sur la page d'un groupe
    private function detail(Groupe $groupe, Request $request): array
    {
        $estAdmin = $groupe->aPourAdmin($request->user());
        // Les administrateurs d'abord, puis les membres par date d'arrivée
        $membres = $groupe->membres()->orderByRaw("groupe_membres.role = 'admin' desc")->orderBy('groupe_membres.created_at')->get();

        return [
            'id' => $groupe->id,
            'nom' => $groupe->nom,
            'description' => $groupe->description,
            'image' => $groupe->image,
            'mon_role' => $estAdmin ? 'admin' : 'membre',
            'lien' => $estAdmin ? $groupe->lienAdhesion() : null, // seuls les admins partagent le lien
            'membres' => $membres->map(fn ($membre) => [
                'id' => $membre->id,
                'prenom' => $membre->prenom,
                'nom' => $membre->nom,
                'email' => $membre->email,
                'photo' => $membre->photo,
                'role' => $membre->pivot->role,
                'depuis' => $membre->pivot->created_at,
            ]),
        ];
    }
}
