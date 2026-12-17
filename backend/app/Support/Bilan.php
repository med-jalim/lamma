<?php

namespace App\Support;

use App\Models\Evenement;
use App\Models\Utilisateur;

/*
  Le bilan du budget d'un événement (BUD-03) : le solde de chacun, puis « qui doit combien à qui ».

  Tous les calculs se font en CENTIMES (des nombres entiers) : 12,50 DH = 1250 centimes.
  Avec des entiers, il n'y a jamais d'erreur d'arrondi (0,1 + 0,2 ne donne pas 0,30000000000000004).

  Le solde d'une personne = ce qu'elle a avancé − ce qu'elle devait.
  - solde > 0 : on lui doit de l'argent
  - solde < 0 : elle doit de l'argent
  - la somme de tous les soldes fait toujours 0
*/
class Bilan
{
    /** @var array<int, int> solde de chaque personne, en centimes : [id_utilisateur => solde] */
    private array $soldes = [];

    /** @var array<int, array{paye: int, part: int}> ce que chacun a payé et sa part, en centimes */
    private array $details = [];

    public function __construct(private Evenement $evenement)
    {
        $this->calculer();
    }

    private function calculer(): void
    {
        // 1. Les dépenses : le payeur avance l'argent, chaque personne concernée doit sa part
        foreach ($this->evenement->depenses()->with('concernes')->get() as $depense) {
            $total = self::enCentimes($depense->montant);
            $concernes = $depense->concernes->sortBy('id')->pluck('id')->values();

            $this->ajouter($depense->payeur_id, paye: $total);
            foreach (self::partager($total, $concernes->count()) as $rang => $part) {
                $this->ajouter($concernes[$rang], part: $part);
            }
        }

        // 2. Les remboursements : celui qui rend l'argent doit moins, celui qui le reçoit attend moins
        foreach ($this->evenement->remboursements as $remboursement) {
            $montant = self::enCentimes($remboursement->montant);
            $this->soldes[$remboursement->payeur_id] = ($this->soldes[$remboursement->payeur_id] ?? 0) + $montant;
            $this->soldes[$remboursement->beneficiaire_id] = ($this->soldes[$remboursement->beneficiaire_id] ?? 0) - $montant;
        }
    }

    private function ajouter(int $utilisateurId, int $paye = 0, int $part = 0): void
    {
        $this->details[$utilisateurId] ??= ['paye' => 0, 'part' => 0];
        $this->details[$utilisateurId]['paye'] += $paye;
        $this->details[$utilisateurId]['part'] += $part;
        $this->soldes[$utilisateurId] = ($this->soldes[$utilisateurId] ?? 0) + $paye - $part;
    }

    /*
      Partage à parts égales : 100 centimes entre 3 personnes → [34, 33, 33].
      Les centimes qui restent vont un par un aux premières personnes : le total tombe toujours juste.
    */
    public static function partager(int $total, int $nombre): array
    {
        $part = intdiv($total, $nombre);
        $reste = $total % $nombre;

        $parts = [];
        for ($rang = 0; $rang < $nombre; $rang++) {
            $parts[] = $part + ($rang < $reste ? 1 : 0);
        }

        return $parts;
    }

    /*
      Qui doit combien à qui, avec le moins de remboursements possible (méthode simple et connue) :
      on prend celui qui doit le plus et celui à qui on doit le plus ; le premier paie au second
      le plus petit des deux montants ; on recommence jusqu'à ce que tout le monde soit à zéro.
      Renvoie une liste de ['de' => id, 'a' => id, 'montant' => centimes].
    */
    public function reglements(): array
    {
        $creanciers = array_filter($this->soldes, fn ($solde) => $solde > 0); // on leur doit
        $debiteurs = array_map(fn ($solde) => -$solde, array_filter($this->soldes, fn ($solde) => $solde < 0)); // ils doivent
        arsort($creanciers);
        arsort($debiteurs);

        $reglements = [];
        while ($creanciers && $debiteurs) {
            $creancier = array_key_first($creanciers);
            $debiteur = array_key_first($debiteurs);
            $montant = min($creanciers[$creancier], $debiteurs[$debiteur]);

            $reglements[] = ['de' => $debiteur, 'a' => $creancier, 'montant' => $montant];

            $creanciers[$creancier] -= $montant;
            $debiteurs[$debiteur] -= $montant;
            // Une personne remise à zéro sort de sa liste ; les autres sont triées à nouveau
            $creanciers = array_filter($creanciers);
            $debiteurs = array_filter($debiteurs);
            arsort($creanciers);
            arsort($debiteurs);
        }

        return $reglements;
    }

    // Le solde, ce qui a été payé et la part de chaque personne qui apparaît dans le budget
    public function soldes(): array
    {
        $resultat = [];
        foreach ($this->soldes as $id => $solde) {
            $resultat[$id] = [
                'paye' => $this->details[$id]['paye'] ?? 0,
                'part' => $this->details[$id]['part'] ?? 0,
                'solde' => $solde,
            ];
        }

        return $resultat;
    }

    // Les personnes du bilan (même celles qui ne sont plus participantes mais ont une dépense)
    public function personnes(): array
    {
        return Utilisateur::whereIn('id', array_keys($this->soldes))->get()->keyBy('id')->all();
    }

    // 12.5 (ou "12.50") → 1250 ; round évite les surprises de la virgule flottante
    public static function enCentimes(string|float $montant): int
    {
        return (int) round(((float) $montant) * 100);
    }

    // 1250 → 12.5 : la forme que l'API renvoie à React
    public static function enUnites(int $centimes): float
    {
        return $centimes / 100;
    }
}
