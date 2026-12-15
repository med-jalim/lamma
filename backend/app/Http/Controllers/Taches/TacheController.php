<?php

namespace App\Http\Controllers\Taches;

use App\Http\Controllers\Controller;
use App\Http\Requests\Taches\TacheRequest;
use App\Http\Resources\TacheResource;
use App\Models\Categorie;
use App\Models\Evenement;
use App\Models\Tache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/*
  Module Tâches (TAC-01 à TAC-05).
  Les tâches appartiennent à un événement : organisateurs et invités les voient,
  les organisateurs les gèrent, chacun peut prendre une tâche libre.
*/
class TacheController extends Controller
{
    // La liste des tâches, et les personnes à qui on peut en confier une
    public function index(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('view', $evenement);

        return response()->json($this->listeComplete($request, $evenement));
    }

    // TAC-01 : créer une tâche
    public function store(TacheRequest $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('update', $evenement);
        $this->verifierModifiable($evenement);
        $this->verifierResponsable($evenement, $request->validated('responsable_id'));

        $evenement->taches()->create($request->validated());

        return response()->json($this->listeComplete($request, $evenement), 201);
    }

    // Modifier une tâche (organisateurs)
    public function update(TacheRequest $request, Tache $tache): JsonResponse
    {
        Gate::authorize('update', $tache);
        $this->verifierModifiable($tache->evenement);
        $this->verifierResponsable($tache->evenement, $request->validated('responsable_id'));

        // Nouvelle échéance : le rappel pourra repartir
        $tache->fill($request->validated());
        if ($tache->isDirty('echeance')) {
            $tache->date_rappel = null;
        }
        $tache->save();

        return response()->json($this->listeComplete($request, $tache->evenement));
    }

    public function destroy(Request $request, Tache $tache): JsonResponse
    {
        Gate::authorize('delete', $tache);

        $evenement = $tache->evenement;
        $tache->delete();

        return response()->json($this->listeComplete($request, $evenement));
    }

    // TAC-03 : faire avancer une tâche (à faire → en cours → terminée, ou annulée)
    public function changerStatut(Request $request, Tache $tache): JsonResponse
    {
        Gate::authorize('changerStatut', $tache);
        $this->verifierModifiable($tache->evenement);

        $request->validate(['statut' => ['required', 'in:a_faire,en_cours,terminee,annulee']]);
        $tache->update(['statut' => $request->statut]);

        return response()->json($this->listeComplete($request, $tache->evenement));
    }

    // TAC-02 : « Je m'en occupe » sur une tâche libre
    public function prendre(Request $request, Tache $tache): JsonResponse
    {
        Gate::authorize('prendre', $tache);
        $this->verifierModifiable($tache->evenement);

        $tache->update(['responsable_id' => $request->user()->id]);

        return response()->json($this->listeComplete($request, $tache->evenement));
    }

    // Rendre une tâche qu'on avait prise : elle redevient libre
    public function liberer(Request $request, Tache $tache): JsonResponse
    {
        Gate::authorize('liberer', $tache);
        $this->verifierModifiable($tache->evenement);

        $tache->update(['responsable_id' => null]);

        return response()->json($this->listeComplete($request, $tache->evenement));
    }

    // TAC-05 : les modèles de listes, par catégorie (ex. Anniversaire → gâteau, bougies...)
    public function modeles(): JsonResponse
    {
        $categories = Categorie::with('modelesTaches')->whereHas('modelesTaches')->orderBy('libelle')->get();

        return response()->json($categories->map(fn ($categorie) => [
            'id' => $categorie->id,
            'libelle' => $categorie->libelle,
            'icone' => $categorie->icone,
            'taches' => $categorie->modelesTaches->pluck('titre'),
        ]));
    }

    // TAC-05 : ajouter d'un coup les tâches d'un modèle (sans recréer celles qui existent déjà)
    public function depuisModele(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('update', $evenement);
        $this->verifierModifiable($evenement);

        $request->validate(['categorie_id' => ['required', 'exists:categories,id']]);
        $titres = Categorie::find($request->categorie_id)->modelesTaches()->pluck('titre');
        $existants = $evenement->taches()->pluck('titre');

        foreach ($titres->diff($existants) as $titre) {
            $evenement->taches()->create(['titre' => $titre, 'priorite' => 'normale']);
        }

        return response()->json($this->listeComplete($request, $evenement), 201);
    }

    // Ce que React affiche : les tâches (par échéance), les personnes, et le droit de tout gérer
    private function listeComplete(Request $request, Evenement $evenement): array
    {
        $taches = $evenement->taches()->with('responsable')
            ->orderByRaw('echeance is null')  // les tâches sans échéance à la fin
            ->orderBy('echeance')
            ->orderBy('id')
            ->get();

        return [
            'taches' => TacheResource::collection($taches)->resolve($request),
            'personnes' => $evenement->participants(),
            'peut_gerer' => $evenement->estOrganisePar($request->user()),
        ];
    }

    // On ne touche plus aux tâches d'un événement terminé, annulé ou archivé
    private function verifierModifiable(Evenement $evenement): void
    {
        if (! $evenement->estModifiable()) {
            abort(422, 'Cet événement est terminé ou annulé : ses tâches ne peuvent plus changer.');
        }
    }

    // Le responsable doit être l'un des participants de l'événement (ou personne : tâche libre)
    private function verifierResponsable(Evenement $evenement, ?int $responsableId): void
    {
        if ($responsableId !== null && ! $evenement->participants()->contains('id', $responsableId)) {
            throw ValidationException::withMessages(['responsable_id' => 'Cette personne ne participe pas à l\'événement.']);
        }
    }
}
