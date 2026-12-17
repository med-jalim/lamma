<?php

namespace App\Http\Controllers\Budget;

use App\Http\Controllers\Controller;
use App\Http\Requests\Budget\RemboursementRequest;
use App\Models\Evenement;
use App\Models\Remboursement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/*
  BUD-04 : déclarer un remboursement fait en dehors de Lamma (espèces, virement), opération O14.
  Règles : les deux personnes sont des participants (C3) et sont différentes ;
  on déclare un remboursement où l'on est soi-même le payeur ou le bénéficiaire (un organisateur : tous).
*/
class RemboursementController extends Controller
{
    public function store(RemboursementRequest $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('participerAuBudget', $evenement);
        abort_if($evenement->statut === 'archive', 422, 'Cet événement est archivé : son budget ne change plus.');

        $participants = $evenement->participantsConfirmes()->pluck('id');
        if (! $participants->contains($request->payeur_id) || ! $participants->contains($request->beneficiaire_id)) {
            throw ValidationException::withMessages(['payeur_id' => 'Les deux personnes doivent participer à l\'événement.']);
        }
        $this->autoriser($request, $evenement, $request->payeur_id, $request->beneficiaire_id);

        $remboursement = new Remboursement($request->safe()->only(['montant', 'date_remboursement']));
        $remboursement->evenement_id = $evenement->id;
        $remboursement->payeur_id = $request->payeur_id;
        $remboursement->beneficiaire_id = $request->beneficiaire_id;
        $remboursement->save();

        return response()->json(['message' => 'Remboursement enregistré.'], 201);
    }

    public function destroy(Request $request, Remboursement $remboursement): JsonResponse
    {
        $evenement = Evenement::findOrFail($remboursement->evenement_id);
        Gate::authorize('participerAuBudget', $evenement);
        abort_if($evenement->statut === 'archive', 422, 'Cet événement est archivé : son budget ne change plus.');
        $this->autoriser($request, $evenement, $remboursement->payeur_id, $remboursement->beneficiaire_id);

        $remboursement->delete();

        return response()->json(['message' => 'Remboursement annulé.']);
    }

    private function autoriser(Request $request, Evenement $evenement, int $payeurId, int $beneficiaireId): void
    {
        $moi = $request->user();
        $concerne = in_array($moi->id, [$payeurId, $beneficiaireId]);
        abort_unless($concerne || $evenement->estOrganisePar($moi), 403, 'Seules les deux personnes concernées et les organisateurs peuvent gérer ce remboursement.');
    }
}
