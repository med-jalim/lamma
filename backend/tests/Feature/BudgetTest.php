<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\CategorieDepense;
use App\Models\Evenement;
use App\Models\Utilisateur;
use App\Support\Bilan;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

/*
  Tests automatiques du budget partagé (BUD-01 à BUD-06).
  Le scénario de base : Sara organise, Karim et Nadia ont confirmé leur venue.
*/
class BudgetTest extends TestCase
{
    use RefreshDatabase;

    private Utilisateur $sara;

    private Utilisateur $karim;

    private Utilisateur $nadia;

    private Evenement $evenement;

    protected function setUp(): void
    {
        parent::setUp();

        $this->sara = $this->creerUtilisateur('sara@test.ma');
        $this->karim = $this->creerUtilisateur('karim@test.ma');
        $this->nadia = $this->creerUtilisateur('nadia@test.ma');

        $categorie = Categorie::firstOrCreate(['libelle' => 'Repas'], ['icone' => 'utensils']);
        $this->evenement = new Evenement(['categorie_id' => $categorie->id, 'titre' => 'Couscous du vendredi', 'date_debut' => now()->addWeek(), 'lieu_nom' => 'Chez Sara']);
        $this->evenement->organisateur_id = $this->sara->id;
        $this->evenement->statut = 'publie';
        $this->evenement->save();

        foreach (['karim@test.ma', 'nadia@test.ma'] as $email) {
            $this->evenement->invitations()->forceCreate(['email' => $email, 'jeton' => Str::random(40), 'statut' => 'confirmee']);
        }
    }

    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => ucfirst(strtok($email, '@')), 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    private function ajouterDepense(Utilisateur $auteur, array $donnees)
    {
        return $this->actingAs($auteur)->postJson('/evenements/'.$this->evenement->id.'/depenses', [
            'libelle' => 'Achat',
            'categorie_depense_id' => CategorieDepense::where('libelle', 'Courses')->value('id'),
            'date_depense' => '2026-12-18',
            ...$donnees,
        ]);
    }

    // ----- BUD-03 : le calcul -----

    public function test_le_partage_tombe_toujours_juste_au_centime(): void
    {
        $this->assertSame([34, 33, 33], Bilan::partager(100, 3));
        $this->assertSame(10000, array_sum(Bilan::partager(10000, 7)));
    }

    public function test_les_soldes_et_qui_doit_combien_a_qui(): void
    {
        $tous = [$this->sara->id, $this->karim->id, $this->nadia->id];
        // Sara paie 300 de courses pour les trois ; Karim paie 90 de boissons pour lui et Nadia
        $this->ajouterDepense($this->sara, ['libelle' => 'Courses', 'montant' => '300', 'payeur_id' => $this->sara->id, 'concernes' => $tous])->assertCreated();
        $this->ajouterDepense($this->karim, ['libelle' => 'Boissons', 'montant' => '90,00', 'payeur_id' => $this->karim->id, 'concernes' => [$this->karim->id, $this->nadia->id]])->assertCreated();

        $budget = $this->actingAs($this->nadia)->getJson('/evenements/'.$this->evenement->id.'/budget')->assertOk();

        // Sara : 300 payés − 100 de part = +200 ; Karim : 90 − (100 + 45) = −55 ; Nadia : 0 − 145 = −145
        $soldes = collect($budget->json('soldes'))->pluck('solde', 'utilisateur_id');
        $this->assertEquals(200, $soldes[$this->sara->id]);
        $this->assertEquals(-55, $soldes[$this->karim->id]);
        $this->assertEquals(-145, $soldes[$this->nadia->id]);
        $this->assertEquals(390, $budget->json('total'));

        // Nadia rend 145 à Sara, Karim rend 55 à Sara
        $this->assertEquals([
            ['de' => $this->nadia->id, 'a' => $this->sara->id, 'montant' => 145],
            ['de' => $this->karim->id, 'a' => $this->sara->id, 'montant' => 55],
        ], $budget->json('reglements'));

        // BUD-04 : Nadia déclare son remboursement ; il ne reste que Karim
        $this->actingAs($this->nadia)->postJson('/evenements/'.$this->evenement->id.'/remboursements', [
            'payeur_id' => $this->nadia->id, 'beneficiaire_id' => $this->sara->id, 'montant' => 145, 'date_remboursement' => '2026-12-20',
        ])->assertCreated();

        $this->actingAs($this->sara)->getJson('/evenements/'.$this->evenement->id.'/budget')
            ->assertJsonCount(1, 'reglements')
            ->assertJsonPath('reglements.0.de', $this->karim->id);
    }

    // ----- BUD-02 : les règles d'une dépense -----

    public function test_seuls_les_participants_confirmes_comptent(): void
    {
        $inconnu = $this->creerUtilisateur('inconnu@test.ma');
        $this->evenement->invitations()->forceCreate(['email' => 'inconnu@test.ma', 'jeton' => Str::random(40), 'statut' => 'peut_etre']);

        // Un invité qui n'a pas confirmé ne voit pas le budget
        $this->actingAs($inconnu)->getJson('/evenements/'.$this->evenement->id.'/budget')->assertForbidden();

        // Et on ne peut pas partager une dépense avec lui
        $this->ajouterDepense($this->sara, ['montant' => 50, 'payeur_id' => $this->sara->id, 'concernes' => [$this->sara->id, $inconnu->id]])
            ->assertUnprocessable()->assertJsonValidationErrors('concernes');
    }

    public function test_un_participant_ne_saisit_que_ses_propres_depenses(): void
    {
        $this->ajouterDepense($this->nadia, ['montant' => 50, 'payeur_id' => $this->karim->id, 'concernes' => [$this->nadia->id]])
            ->assertUnprocessable()->assertJsonValidationErrors('payeur_id');

        // L'organisatrice, elle, peut saisir un achat payé par Karim
        $this->ajouterDepense($this->sara, ['montant' => 50, 'payeur_id' => $this->karim->id, 'concernes' => [$this->nadia->id]])->assertCreated();
    }

    public function test_seuls_le_payeur_et_les_organisateurs_modifient_une_depense(): void
    {
        $this->ajouterDepense($this->karim, ['montant' => 60, 'payeur_id' => $this->karim->id, 'concernes' => [$this->karim->id]])->assertCreated();
        $depense = $this->evenement->depenses()->first();

        $this->actingAs($this->nadia)->deleteJson('/depenses/'.$depense->id)->assertForbidden();

        $this->actingAs($this->karim)->putJson('/depenses/'.$depense->id, [
            'libelle' => 'Jus d\'orange', 'montant' => 75, 'categorie_depense_id' => $depense->categorie_depense_id,
            'date_depense' => '2026-12-19', 'payeur_id' => $this->karim->id, 'concernes' => [$this->karim->id, $this->nadia->id],
        ])->assertOk();
        $this->assertEquals(75, $depense->fresh()->montant);
        $this->assertCount(2, $depense->fresh()->concernes);

        $this->actingAs($this->sara)->deleteJson('/depenses/'.$depense->id)->assertOk();
    }

    public function test_le_ticket_va_dans_r2_et_part_avec_la_depense(): void
    {
        $this->ajouterDepense($this->sara, [
            'montant' => 120, 'payeur_id' => $this->sara->id, 'concernes' => [$this->sara->id],
            'justificatif' => UploadedFile::fake()->create('ticket.pdf', 100, 'application/pdf'),
        ])->assertCreated();
        Storage::disk('r2')->assertCount('justificatifs', 1);

        $depense = $this->evenement->depenses()->first();
        $this->actingAs($this->sara)->deleteJson('/depenses/'.$depense->id)->assertOk();
        Storage::disk('r2')->assertCount('justificatifs', 0);
    }

    public function test_un_evenement_archive_ne_change_plus(): void
    {
        $this->evenement->statut = 'archive';
        $this->evenement->save();

        $this->ajouterDepense($this->sara, ['montant' => 10, 'payeur_id' => $this->sara->id, 'concernes' => [$this->sara->id]])->assertUnprocessable();
    }

    // ----- BUD-04 : remboursements -----

    public function test_on_ne_se_rembourse_pas_soi_meme_et_un_tiers_ne_declare_rien(): void
    {
        $url = '/evenements/'.$this->evenement->id.'/remboursements';

        $this->actingAs($this->karim)->postJson($url, ['payeur_id' => $this->karim->id, 'beneficiaire_id' => $this->karim->id, 'montant' => 10, 'date_remboursement' => '2026-12-20'])
            ->assertUnprocessable()->assertJsonValidationErrors('beneficiaire_id');

        // Karim ne peut pas déclarer un remboursement entre Nadia et Sara
        $this->actingAs($this->karim)->postJson($url, ['payeur_id' => $this->nadia->id, 'beneficiaire_id' => $this->sara->id, 'montant' => 10, 'date_remboursement' => '2026-12-20'])
            ->assertForbidden();
    }

    // ----- BUD-01 et BUD-06 -----

    public function test_seul_un_organisateur_fixe_le_budget_prevu(): void
    {
        $url = '/evenements/'.$this->evenement->id.'/budget';

        $this->actingAs($this->karim)->putJson($url, ['budget_prevu' => 500, 'devise' => 'MAD'])->assertForbidden();
        $this->actingAs($this->sara)->putJson($url, ['budget_prevu' => '1 500,50', 'devise' => 'EUR'])
            ->assertOk()
            ->assertJsonPath('budget_prevu', 1500.5)
            ->assertJsonPath('devise', 'EUR');
    }

    public function test_exporter_le_bilan_en_csv_et_en_pdf(): void
    {
        $this->ajouterDepense($this->sara, ['libelle' => 'Semoule', 'montant' => 30, 'payeur_id' => $this->sara->id, 'concernes' => [$this->sara->id, $this->karim->id]]);
        $url = '/evenements/'.$this->evenement->id.'/budget/export';

        $csv = $this->actingAs($this->karim)->get($url.'?format=csv')->assertOk();
        $this->assertStringContainsString('Semoule', $csv->streamedContent());
        $this->assertStringContainsString('"Karim Test";"Sara Test";15,00', $csv->streamedContent());

        $pdf = $this->actingAs($this->karim)->get($url.'?format=pdf')->assertOk();
        $this->assertSame('application/pdf', $pdf->headers->get('Content-Type'));
    }
}
