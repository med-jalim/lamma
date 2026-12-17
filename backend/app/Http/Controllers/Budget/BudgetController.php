<?php

namespace App\Http\Controllers\Budget;

use App\Http\Controllers\Controller;
use App\Models\CategorieDepense;
use App\Models\Evenement;
use App\Support\Bilan;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

/*
  Le budget partagé d'un événement (BUD) :
  - show       : tout ce que l'onglet « Budget » affiche (dépenses, soldes, qui doit à qui, graphique)
  - prevision  : BUD-01, le budget prévu et la devise (organisateurs)
  - exporter   : BUD-06, le bilan en CSV ou en PDF
  Les dépenses et les remboursements sont dans DepenseController et RemboursementController.
*/
class BudgetController extends Controller
{
    public function show(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('participerAuBudget', $evenement);

        return response()->json($this->resume($evenement, $request));
    }

    // BUD-01 : budget prévisionnel et devise
    public function prevision(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('update', $evenement);
        $request->merge(['budget_prevu' => is_string($request->budget_prevu) ? str_replace([',', ' '], ['.', ''], $request->budget_prevu) : $request->budget_prevu]);
        $donnees = $request->validate([
            'budget_prevu' => ['nullable', 'numeric', 'min:0', 'max:9999999.99'],
            'devise' => ['required', 'in:MAD,EUR,USD'],
        ], [
            'budget_prevu.numeric' => 'Le budget doit être un nombre, par exemple 1500.',
            'budget_prevu.min' => 'Le budget ne peut pas être négatif.',
        ]);

        $evenement->update($donnees);

        return response()->json(['message' => 'Budget prévu enregistré.', ...$this->resume($evenement, $request)]);
    }

    // BUD-06 : le bilan à télécharger, en CSV (pour Excel) ou en PDF (pour imprimer ou envoyer)
    public function exporter(Request $request, Evenement $evenement): Response
    {
        Gate::authorize('participerAuBudget', $evenement);
        $format = $request->query('format') === 'pdf' ? 'pdf' : 'csv';

        $resume = $this->resume($evenement, $request);
        $nomFichier = 'budget-'.Str::slug($evenement->titre).'.'.$format;

        if ($format === 'pdf') {
            return Pdf::loadView('budget.bilan', ['evenement' => $evenement, 'resume' => $resume])->download($nomFichier);
        }

        return response()->streamDownload(function () use ($evenement, $resume) {
            $this->ecrireCsv($evenement, $resume);
        }, $nomFichier, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /*
      Le CSV : trois parties séparées par une ligne vide (dépenses, soldes, remboursements à faire).
      Le point-virgule sépare les colonnes : c'est ce qu'attend Excel en français.
      Le « BOM » au début dit à Excel que le fichier est en UTF-8 (sinon les accents sont abîmés).
    */
    private function ecrireCsv(Evenement $evenement, array $resume): void
    {
        $sortie = fopen('php://output', 'w');
        fwrite($sortie, "\xEF\xBB\xBF");
        $nom = fn ($id) => $resume['noms'][$id] ?? '?';
        $montant = fn ($valeur) => number_format($valeur, 2, ',', '');

        fputcsv($sortie, ['Budget de « '.$evenement->titre.' »', 'Devise : '.$evenement->devise], ';');
        fputcsv($sortie, [], ';');
        fputcsv($sortie, ['Date', 'Dépense', 'Catégorie', 'Montant', 'Payé par', 'Partagé entre'], ';');
        foreach ($resume['depenses'] as $depense) {
            fputcsv($sortie, [
                $depense['date_depense'], $depense['libelle'], $depense['categorie']['libelle'], $montant($depense['montant']),
                $nom($depense['payeur_id']), collect($depense['concernes'])->map($nom)->join(', '),
            ], ';');
        }
        fputcsv($sortie, ['', 'Total', '', $montant($resume['total'])], ';');

        fputcsv($sortie, [], ';');
        fputcsv($sortie, ['Personne', 'A payé', 'Sa part', 'Solde'], ';');
        foreach ($resume['soldes'] as $solde) {
            fputcsv($sortie, [$nom($solde['utilisateur_id']), $montant($solde['paye']), $montant($solde['part']), $montant($solde['solde'])], ';');
        }

        fputcsv($sortie, [], ';');
        fputcsv($sortie, ['Qui rembourse', 'À qui', 'Montant'], ';');
        foreach ($resume['reglements'] as $reglement) {
            fputcsv($sortie, [$nom($reglement['de']), $nom($reglement['a']), $montant($reglement['montant'])], ';');
        }

        fclose($sortie);
    }

    // Tout le budget, dans la forme qu'attend React (montants en unités, ex. 49.9)
    private function resume(Evenement $evenement, Request $request): array
    {
        $moi = $request->user();
        $estOrganisateur = $evenement->estOrganisePar($moi);
        $bilan = new Bilan($evenement);

        $depenses = $evenement->depenses()->with(['categorie', 'concernes:id'])->orderByDesc('date_depense')->orderByDesc('id')->get();
        $remboursements = $evenement->remboursements()->orderByDesc('date_remboursement')->orderByDesc('id')->get();

        // Tous les noms utiles : participants actuels et personnes présentes dans le bilan
        $participants = $evenement->participantsConfirmes();
        $personnes = $participants->keyBy('id')->union($bilan->personnes());

        $total = $depenses->sum(fn ($depense) => Bilan::enCentimes($depense->montant));

        // BUD-05 : le réel par catégorie, du plus gros au plus petit
        $parCategorie = $depenses->groupBy('categorie_depense_id')
            ->map(fn ($groupe) => [
                'categorie' => $groupe->first()->categorie,
                'montant' => Bilan::enUnites($groupe->sum(fn ($depense) => Bilan::enCentimes($depense->montant))),
            ])
            ->sortByDesc('montant')->values();

        return [
            'devise' => $evenement->devise,
            'budget_prevu' => $evenement->budget_prevu !== null ? (float) $evenement->budget_prevu : null,
            'total' => Bilan::enUnites($total),
            'par_categorie' => $parCategorie,
            'modifiable' => $evenement->statut !== 'archive', // un événement archivé ne change plus
            'est_organisateur' => $estOrganisateur,
            'moi' => $moi->id,
            'categories' => CategorieDepense::orderBy('id')->get(),
            'participants' => $participants->map(fn ($personne) => [
                'id' => $personne->id, 'prenom' => $personne->prenom, 'nom' => $personne->nom, 'photo' => $personne->photo,
            ])->values(),
            'noms' => $personnes->map(fn ($personne) => $personne->prenom.' '.$personne->nom)->all(),
            'depenses' => $depenses->map(fn ($depense) => [
                'id' => $depense->id,
                'libelle' => $depense->libelle,
                'montant' => (float) $depense->montant,
                'date_depense' => $depense->date_depense->format('Y-m-d'),
                'categorie' => $depense->categorie,
                'payeur_id' => $depense->payeur_id,
                'concernes' => $depense->concernes->pluck('id'),
                'justificatif' => $depense->justificatif,
                // Modifier ou supprimer : celui qui a payé, ou un organisateur
                'peut_modifier' => $estOrganisateur || $depense->payeur_id === $moi->id,
            ]),
            'remboursements' => $remboursements->map(fn ($remboursement) => [
                'id' => $remboursement->id,
                'payeur_id' => $remboursement->payeur_id,
                'beneficiaire_id' => $remboursement->beneficiaire_id,
                'montant' => (float) $remboursement->montant,
                'date_remboursement' => $remboursement->date_remboursement->format('Y-m-d'),
                'peut_supprimer' => $estOrganisateur || in_array($moi->id, [$remboursement->payeur_id, $remboursement->beneficiaire_id]),
            ]),
            'soldes' => collect($bilan->soldes())
                ->map(fn ($ligne, $id) => [
                    'utilisateur_id' => $id,
                    'paye' => Bilan::enUnites($ligne['paye']),
                    'part' => Bilan::enUnites($ligne['part']),
                    'solde' => Bilan::enUnites($ligne['solde']),
                ])
                ->sortByDesc('solde')->values(),
            'reglements' => collect($bilan->reglements())
                ->map(fn ($reglement) => [...$reglement, 'montant' => Bilan::enUnites($reglement['montant'])]),
        ];
    }
}
