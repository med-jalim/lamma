<?php

namespace App\Http\Controllers\Sondages;

use App\Http\Controllers\Controller;
use App\Http\Requests\Sondages\SondageRequest;
use App\Http\Resources\EvenementResource;
use App\Models\Evenement;
use App\Models\OptionSondage;
use App\Models\Sondage;
use App\Support\Prevenir;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/*
  Sondages (SON-01 à SON-03, opérations O15 et O16).
  Règles :
  - les organisateurs créent, clôturent et suppriment un sondage
  - toutes les personnes invitées voient les résultats
  - les participants confirmés votent, et changent leur vote jusqu'à la clôture
*/
class SondageController extends Controller
{
    public function index(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('view', $evenement);

        return response()->json($this->liste($request, $evenement));
    }

    // SON-01 : créer un sondage avec ses options, puis prévenir les participants
    public function store(SondageRequest $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('update', $evenement);
        $this->verifierEvenementActif($evenement);
        $moi = $request->user();

        DB::transaction(function () use ($request, $evenement, $moi) {
            $sondage = new Sondage($request->safe()->except('options'));
            $sondage->evenement_id = $evenement->id;
            $sondage->createur_id = $moi->id;
            $sondage->save();
            $sondage->options()->createMany(array_map(fn ($libelle) => ['libelle' => $libelle], $request->validated('options')));
        });

        foreach ($evenement->participantsConfirmes()->where('id', '!=', $moi->id) as $personne) {
            Prevenir::personne($personne, 'sondage', $moi->prenom.' demande votre avis dans « '.$evenement->titre.' ».', $evenement);
        }

        return response()->json(['message' => 'Sondage lancé.', ...$this->liste($request, $evenement)], 201);
    }

    /*
      SON-02 / O15 : voter. On reçoit TOUS les choix de la personne, qui remplacent les anciens.
      Une liste vide retire son vote.
    */
    public function voter(Request $request, Sondage $sondage): JsonResponse
    {
        Gate::authorize('voter', $sondage->evenement);
        $this->verifierEvenementActif($sondage->evenement);
        $request->validate(['options' => ['present', 'array'], 'options.*' => ['integer', 'distinct']]);
        $moi = $request->user();
        $choix = $request->input('options');

        DB::transaction(function () use ($sondage, $moi, $choix) {
            // Le sondage est verrouillé : deux clics en même temps ne donnent pas deux votes (règle C2)
            $sondage = Sondage::whereKey($sondage->id)->lockForUpdate()->firstOrFail();
            abort_unless($sondage->estOuvert(), 422, 'Ce sondage est clos : on ne peut plus voter.');

            $idsPossibles = $sondage->options->pluck('id');
            if (collect($choix)->diff($idsPossibles)->isNotEmpty()) {
                throw ValidationException::withMessages(['options' => 'Cette option ne fait pas partie du sondage.']);
            }
            if (! $sondage->choix_multiple && count($choix) > 1) {
                throw ValidationException::withMessages(['options' => 'Un seul choix est possible pour ce sondage.']);
            }

            DB::table('votes')->where('utilisateur_id', $moi->id)->whereIn('option_id', $idsPossibles)->delete();
            foreach ($choix as $optionId) {
                DB::table('votes')->insert(['utilisateur_id' => $moi->id, 'option_id' => $optionId, 'date_vote' => now()]);
            }
        });

        return response()->json($this->liste($request, $sondage->evenement));
    }

    // SON-03 / O16 : clôturer à la main
    public function cloturer(Request $request, Sondage $sondage): JsonResponse
    {
        Gate::authorize('update', $sondage->evenement);
        abort_unless($sondage->estOuvert(), 422, 'Ce sondage est déjà clos.');

        $sondage->statut = 'clos';
        $sondage->save();

        return response()->json(['message' => 'Sondage clos.', ...$this->liste($request, $sondage->evenement)]);
    }

    // SON-03 : appliquer l'option gagnante à l'événement. En cas d'égalité, l'organisateur choisit parmi les gagnantes.
    public function appliquer(Request $request, Sondage $sondage): JsonResponse
    {
        $evenement = $sondage->evenement;
        Gate::authorize('update', $evenement);
        $this->verifierEvenementActif($evenement);
        abort_if($sondage->estOuvert(), 422, 'Clôturez le sondage avant d\'appliquer le résultat.');

        $option = $sondage->optionsGagnantes()->firstWhere('id', $request->integer('option_id'));
        abort_if($option === null, 422, 'Seule une option gagnante peut être appliquée.');
        abort_if($option->estAppliqueeA($evenement), 422, 'L\'événement correspond déjà à ce résultat.');

        $option->appliquerA($evenement);
        abort_if($evenement->isDirty('date_debut') && $evenement->date_debut->isPast(), 422, 'Cette date est déjà passée.');
        abort_if(mb_strlen($evenement->description ?? '') > 2000, 422, 'La description de l\'événement est trop longue pour y ajouter le résultat.');
        $evenement->save();
        $evenement->prevenirSiDateOuLieuChange(); // EVT-04

        return response()->json([
            'message' => 'Résultat appliqué à l\'événement.',
            'evenement' => new EvenementResource($evenement->load('categorie')),
            ...$this->liste($request, $evenement),
        ]);
    }

    public function destroy(Request $request, Sondage $sondage): JsonResponse
    {
        Gate::authorize('update', $sondage->evenement);
        $sondage->delete(); // ses options et leurs votes partent avec (cascade)

        return response()->json(['message' => 'Sondage supprimé.', ...$this->liste($request, $sondage->evenement)]);
    }

    private function verifierEvenementActif(Evenement $evenement): void
    {
        abort_unless($evenement->accepteDesReponses(), 422, 'Les sondages sont possibles seulement pour un événement publié ou en cours.');
    }

    // Ce que l'onglet « Sondages » affiche. Chaque action renvoie la liste à jour : React n'a pas à recharger.
    private function liste(Request $request, Evenement $evenement): array
    {
        $moi = $request->user();
        $actif = $evenement->accepteDesReponses();

        $sondages = $evenement->sondages()
            ->with(['createur:id,prenom', 'options.votants:id,prenom,nom,photo'])
            ->latest('id')
            ->get()
            ->sortByDesc(fn ($sondage) => $sondage->estOuvert()) // les sondages ouverts d'abord
            ->values();

        return [
            'est_organisateur' => $evenement->estOrganisePar($moi),
            'evenement_actif' => $actif,
            'peut_voter' => $actif && Gate::allows('voter', $evenement),
            'sondages' => $sondages->map(fn ($sondage) => $this->enDetail($sondage, $evenement, $moi->id)),
        ];
    }

    private function enDetail(Sondage $sondage, Evenement $evenement, int $moi): array
    {
        $ouvert = $sondage->estOuvert();
        $gagnantes = $ouvert ? collect() : $sondage->optionsGagnantes()->pluck('id');

        return [
            'id' => $sondage->id,
            'question' => $sondage->question,
            'type' => $sondage->type,
            'choix_multiple' => $sondage->choix_multiple,
            'date_cloture' => $sondage->date_cloture?->format('Y-m-d\TH:i'),
            'ouvert' => $ouvert,
            'createur' => $sondage->createur->prenom,
            'nb_votants' => $sondage->options->flatMap->votants->unique('id')->count(),
            'options' => $sondage->options->map(fn (OptionSondage $option) => [
                'id' => $option->id,
                'libelle' => $option->libelle,
                'votants' => $option->votants->map->only(['id', 'prenom', 'nom', 'photo']),
                'choisie' => $option->votants->contains('id', $moi), // mon vote
                'gagnante' => $gagnantes->contains($option->id),
                'appliquee' => $option->setRelation('sondage', $sondage)->estAppliqueeA($evenement),
            ]),
        ];
    }
}
