<?php

namespace App\Http\Controllers\Budget;

use App\Http\Controllers\Controller;
use App\Http\Requests\Budget\DepenseRequest;
use App\Models\Depense;
use App\Models\Evenement;
use App\Support\Fichiers;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/*
  BUD-02 : ajouter, modifier et supprimer une dépense (opération O13).
  Règles :
  - le payeur et les personnes concernées sont des participants de l'événement (C3)
  - un participant ne saisit que ce qu'il a payé lui-même ; un organisateur peut tout saisir
  - modifier ou supprimer : celui qui a payé, ou un organisateur
  - un événement archivé ne change plus
*/
class DepenseController extends Controller
{
    public function store(DepenseRequest $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('participerAuBudget', $evenement);
        $this->verifier($request, $evenement);

        DB::transaction(function () use ($request, $evenement) {
            $depense = new Depense($request->safe()->only(['libelle', 'montant', 'date_depense', 'categorie_depense_id']));
            $depense->evenement_id = $evenement->id;
            $depense->payeur_id = $request->payeur_id;
            if ($request->hasFile('justificatif')) {
                $depense->justificatif = Fichiers::envoyer($request->file('justificatif'), 'justificatifs');
            }
            $depense->save();
            $depense->concernes()->sync($request->concernes); // PARTAGER
        });

        return response()->json(['message' => 'Dépense ajoutée.'], 201);
    }

    // Le formulaire arrive en POST avec « _method=PUT » : c'est ainsi qu'on envoie un fichier en modification
    public function update(DepenseRequest $request, Depense $depense): JsonResponse
    {
        $evenement = $depense->evenement;
        $this->autoriserModification($request, $depense);
        $this->verifier($request, $evenement);

        $ancienJustificatif = $depense->justificatif;
        $depense->fill($request->safe()->only(['libelle', 'montant', 'date_depense', 'categorie_depense_id']));
        $depense->payeur_id = $request->payeur_id;
        if ($request->hasFile('justificatif')) {
            $depense->justificatif = Fichiers::envoyer($request->file('justificatif'), 'justificatifs');
        } elseif ($request->boolean('retirer_justificatif')) {
            $depense->justificatif = null;
        }

        DB::transaction(function () use ($request, $depense) {
            $depense->save();
            $depense->concernes()->sync($request->concernes);
        });

        // L'ancien ticket est effacé de R2 s'il a été remplacé ou retiré
        if ($ancienJustificatif !== $depense->justificatif) {
            Fichiers::supprimer($ancienJustificatif);
        }

        return response()->json(['message' => 'Dépense modifiée.']);
    }

    public function destroy(Request $request, Depense $depense): JsonResponse
    {
        $this->autoriserModification($request, $depense);

        $justificatif = $depense->justificatif;
        $depense->delete(); // ses lignes de PARTAGER partent avec (cascade)
        Fichiers::supprimer($justificatif);

        return response()->json(['message' => 'Dépense supprimée.']);
    }

    private function autoriserModification(Request $request, Depense $depense): void
    {
        $evenement = $depense->evenement;
        Gate::authorize('participerAuBudget', $evenement);
        $moi = $request->user();
        abort_unless($depense->payeur_id === $moi->id || $evenement->estOrganisePar($moi), 403, 'Seuls la personne qui a payé et les organisateurs peuvent changer cette dépense.');
    }

    // Les règles qui ne sont pas de simples formats (O13 : « contrôler le payeur et les personnes concernées »)
    private function verifier(DepenseRequest $request, Evenement $evenement): void
    {
        abort_if($evenement->statut === 'archive', 422, 'Cet événement est archivé : son budget ne change plus.');

        $participants = $evenement->participantsConfirmes()->pluck('id');
        $moi = $request->user();

        if (! $participants->contains($request->payeur_id)) {
            throw ValidationException::withMessages(['payeur_id' => 'Le payeur doit participer à l\'événement.']);
        }
        // (int) : envoyé en FormData, l'identifiant arrive sous forme de texte (« 3 »)
        if ((int) $request->payeur_id !== $moi->id && ! $evenement->estOrganisePar($moi)) {
            throw ValidationException::withMessages(['payeur_id' => 'Vous ne pouvez saisir que vos propres dépenses.']);
        }
        if (collect($request->concernes)->diff($participants)->isNotEmpty()) {
            throw ValidationException::withMessages(['concernes' => 'Seuls les participants peuvent partager une dépense.']);
        }
    }
}
