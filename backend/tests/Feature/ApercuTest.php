<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\CategorieDepense;
use App\Models\Evenement;
use App\Models\Groupe;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Tests\TestCase;

/*
  Tests automatiques de l'aperçu d'un événement (le résumé de chaque section).
  Sara organise ; Karim a confirmé ; Nadia est invitée mais n'a pas répondu ; Omar n'a rien à voir avec l'événement.
*/
class ApercuTest extends TestCase
{
    use RefreshDatabase;

    private Utilisateur $sara;

    private Utilisateur $karim;

    private Utilisateur $nadia;

    private Utilisateur $omar;

    private Evenement $evenement;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();

        $this->sara = $this->creerUtilisateur('sara@test.ma');
        $this->karim = $this->creerUtilisateur('karim@test.ma');
        $this->nadia = $this->creerUtilisateur('nadia@test.ma');
        $this->omar = $this->creerUtilisateur('omar@test.ma');

        $this->evenement = new Evenement([
            'categorie_id' => Categorie::firstOrCreate(['libelle' => 'Repas'], ['icone' => 'utensils'])->id,
            'titre' => 'Couscous du vendredi', 'lieu_nom' => 'Chez Sara',
            'date_debut' => now()->addWeek(), 'date_fin' => now()->addWeek()->addHours(3),
        ]);
        $this->evenement->organisateur_id = $this->sara->id;
        $this->evenement->statut = 'publie';
        $this->evenement->save();

        foreach (['karim' => 'confirmee', 'nadia' => 'sans_reponse'] as $nom => $statut) {
            $this->evenement->invitations()->forceCreate([
                'email' => $nom.'@test.ma', 'utilisateur_id' => $this->$nom->id, 'jeton' => Str::random(40), 'statut' => $statut,
            ]);
        }
    }

    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => ucfirst(strtok($email, '@')), 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    private function apercu(Utilisateur $personne)
    {
        return $this->actingAs($personne)->getJson("/evenements/{$this->evenement->id}/apercu");
    }

    public function test_l_organisateur_voit_le_resume_des_invites(): void
    {
        $this->apercu($this->sara)->assertOk()
            ->assertJsonPath('invites.total', 2)
            ->assertJsonPath('invites.compteurs.confirmee', 1)
            ->assertJsonPath('invites.compteurs.sans_reponse', 1)
            ->assertJsonPath('invites.viennent.0.prenom', 'Karim')
            ->assertJsonMissing(['email' => 'karim@test.ma']);
    }

    public function test_chacun_ne_voit_que_les_sections_permises(): void
    {
        // Karim vient : tout sauf la liste des invités
        $this->apercu($this->karim)->assertOk()->assertJsonPath('invites', null)
            ->assertJsonPath('budget.total', 0)->assertJsonPath('echanges.total', 0)->assertJsonPath('album.total', 0);

        // Nadia n'a pas répondu : pas de budget non plus
        $this->apercu($this->nadia)->assertOk()->assertJsonPath('invites', null)->assertJsonPath('budget', null)
            ->assertJsonPath('echanges.total', 0);

        // Omar n'est pas invité
        $this->apercu($this->omar)->assertForbidden();
    }

    public function test_un_membre_du_groupe_sans_reponse_ne_voit_ni_les_echanges_ni_l_album(): void
    {
        $famille = Groupe::create(['nom' => 'La famille']);
        $famille->membres()->attach($this->omar->id, ['role' => 'membre']);
        $this->evenement->update(['visibilite' => 'groupe', 'groupe_id' => $famille->id]);
        $this->evenement->taches()->create(['titre' => 'Le pain']);

        $this->apercu($this->omar)->assertOk()
            ->assertJsonPath('echanges', null)->assertJsonPath('album', null)->assertJsonPath('budget', null)
            ->assertJsonPath('taches.total', 1)
            ->assertJsonPath('taches.premieres.0.peut_prendre', false);
    }

    public function test_les_taches_restantes_passent_avant_les_terminees(): void
    {
        $this->evenement->taches()->createMany([
            ['titre' => 'Les chaises', 'statut' => 'terminee', 'responsable_id' => $this->karim->id],
            ['titre' => 'Le pain'],
            ['titre' => 'Le thé', 'responsable_id' => $this->sara->id],
            ['titre' => 'Abandonnée', 'statut' => 'annulee'],
        ]);

        $taches = $this->apercu($this->nadia)->assertOk()->json('taches');

        $this->assertSame(3, $taches['total']); // la tâche annulée ne compte pas
        $this->assertSame(1, $taches['terminees']);
        $this->assertSame(['Le pain'], $taches['libres']);
        $this->assertSame(['Le pain', 'Le thé', 'Les chaises'], array_column($taches['premieres'], 'titre'));
        $this->assertSame([true, false, false], array_column($taches['premieres'], 'peut_prendre'));
    }

    public function test_le_sondage_montre_est_celui_ou_je_n_ai_pas_vote(): void
    {
        foreach (['On mange quoi ?', 'On fait quoi ?'] as $question) {
            $this->actingAs($this->sara)->postJson("/evenements/{$this->evenement->id}/sondages", [
                'question' => $question, 'type' => 'menu', 'choix_multiple' => false, 'options' => ['Couscous', 'Tajine'],
            ])->assertCreated();
        }
        $recent = $this->evenement->sondages()->latest('id')->first();
        $this->actingAs($this->karim)->putJson("/sondages/{$recent->id}/vote", ['options' => [$recent->options[0]->id]])->assertOk();

        $this->apercu($this->karim)->assertJsonPath('sondages.ouverts', 2)
            ->assertJsonPath('sondages.sondage.question', 'On mange quoi ?')->assertJsonPath('sondages.sondage.a_voter', true);
        $this->apercu($this->sara)->assertJsonPath('sondages.sondage.question', 'On fait quoi ?')
            ->assertJsonPath('sondages.sondage.options.0.votes', 1)->assertJsonPath('sondages.sondage.nb_votants', 1);
        // Nadia n'a pas confirmé sa venue : elle ne peut pas encore voter
        $this->apercu($this->nadia)->assertJsonPath('sondages.sondage.a_voter', false);
    }

    public function test_le_budget_donne_le_total_et_ma_part(): void
    {
        $depense = $this->evenement->depenses()->forceCreate([
            'libelle' => 'Viande', 'montant' => 300, 'date_depense' => '2026-12-01', 'payeur_id' => $this->sara->id,
            'categorie_depense_id' => CategorieDepense::firstOrCreate(['libelle' => 'Nourriture'], ['icone' => 'utensils'])->id,
        ]);
        $depense->concernes()->attach([$this->sara->id, $this->karim->id]);

        $this->apercu($this->karim)->assertJsonPath('budget.total', 300)->assertJsonPath('budget.ma_part', 150);
    }

    public function test_les_deux_derniers_messages_visibles(): void
    {
        foreach (['Bonjour', 'Masqué', 'J\'apporte le thé', 'Merci !'] as $contenu) {
            $this->actingAs($this->karim)->postJson("/evenements/{$this->evenement->id}/commentaires", ['contenu' => $contenu])->assertCreated();
        }
        $this->evenement->commentaires()->where('contenu', 'Masqué')->update(['statut' => 'masque']);

        $echanges = $this->apercu($this->sara)->json('echanges');
        $this->assertSame(3, $echanges['total']);
        $this->assertSame(['Merci !', 'J\'apporte le thé'], array_column($echanges['derniers'], 'contenu'));
        $this->assertSame('Karim', $echanges['derniers'][0]['auteur']['prenom']);
    }

    public function test_un_brouillon_ne_montre_que_les_invites_et_les_taches(): void
    {
        $this->evenement->statut = 'brouillon';
        $this->evenement->save();

        $this->apercu($this->sara)->assertOk()->assertJsonPath('taches.total', 0)
            ->assertJsonPath('sondages', null)->assertJsonPath('budget', null)->assertJsonPath('echanges', null)->assertJsonPath('album', null);
    }
}
