<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Evenement;
use App\Models\Notification as NotificationLamma;
use App\Models\Sondage;
use App\Models\Utilisateur;
use App\Notifications\EvenementModifie;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Tests\TestCase;

/*
  Tests automatiques des sondages (SON-01 à SON-03).
  Sara organise ; Karim a confirmé ; Nadia est invitée mais n'a pas répondu ; Omar n'a rien à voir avec l'événement.
*/
class SondagesTest extends TestCase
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
        $this->travelTo('2026-12-01 10:00'); // « Aujourd'hui » est fixé

        $this->sara = $this->creerUtilisateur('sara@test.ma');
        $this->karim = $this->creerUtilisateur('karim@test.ma');
        $this->nadia = $this->creerUtilisateur('nadia@test.ma');
        $this->omar = $this->creerUtilisateur('omar@test.ma');

        $categorie = Categorie::firstOrCreate(['libelle' => 'Repas'], ['icone' => 'utensils']);
        $this->evenement = new Evenement([
            'categorie_id' => $categorie->id, 'titre' => 'Couscous du vendredi',
            'date_debut' => '2027-01-10 19:00', 'date_fin' => '2027-01-10 23:00',
            'lieu_nom' => 'Chez Sara', 'lieu_adresse' => 'Rue des Orangers',
        ]);
        $this->evenement->organisateur_id = $this->sara->id;
        $this->evenement->statut = 'publie';
        $this->evenement->save();

        foreach (['karim@test.ma' => 'confirmee', 'nadia@test.ma' => 'sans_reponse'] as $email => $statut) {
            $this->evenement->invitations()->forceCreate(['email' => $email, 'jeton' => Str::random(40), 'statut' => $statut]);
        }
    }

    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => ucfirst(strtok($email, '@')), 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    // Envoie la création d'un sondage (Sara, sauf si on précise quelqu'un d'autre)
    private function envoyer(array $changements = [], ?Utilisateur $auteur = null)
    {
        return $this->actingAs($auteur ?? $this->sara)->postJson("/evenements/{$this->evenement->id}/sondages", array_merge([
            'question' => 'On mange quoi ?', 'type' => 'menu', 'choix_multiple' => false, 'options' => ['Couscous', 'Tajine', 'Pastilla'],
        ], $changements));
    }

    private function creerSondage(array $changements = []): Sondage
    {
        $this->envoyer($changements)->assertCreated();

        return Sondage::latest('id')->first();
    }

    // $rangs : les positions des options choisies, par exemple [0] pour la première
    private function voter(Utilisateur $personne, Sondage $sondage, array $rangs)
    {
        $ids = array_map(fn ($rang) => $sondage->options[$rang]->id, $rangs);

        return $this->actingAs($personne)->putJson("/sondages/{$sondage->id}/vote", ['options' => $ids]);
    }

    // ----- SON-01 : créer -----

    public function test_l_organisateur_lance_un_sondage_et_les_participants_sont_prevenus(): void
    {
        $this->envoyer()->assertCreated()
            ->assertJsonPath('sondages.0.question', 'On mange quoi ?')
            ->assertJsonCount(3, 'sondages.0.options');

        // Karim a confirmé : il est prévenu. Nadia ne peut pas encore voter, Sara a créé le sondage.
        $this->assertSame([$this->karim->id], NotificationLamma::pluck('utilisateur_id')->all());
    }

    public function test_un_sondage_a_de_2_a_10_options_differentes(): void
    {
        $this->envoyer(['options' => ['Couscous', '', null]])->assertJsonValidationErrors('options');
        $this->envoyer(['options' => range(1, 11)])->assertJsonValidationErrors('options');
        $this->envoyer(['options' => ['Couscous', 'couscous']])->assertJsonValidationErrors('options.0');
        $this->envoyer(['type' => 'date', 'options' => ['2027-01-10T19:00', '2020-01-01T19:00']])->assertJsonValidationErrors('options.1');
        $this->assertSame(0, Sondage::count());
    }

    public function test_seuls_les_organisateurs_creent_cloturent_et_suppriment(): void
    {
        $this->envoyer([], $this->karim)->assertForbidden();

        $sondage = $this->creerSondage();
        $this->actingAs($this->karim)->postJson("/sondages/{$sondage->id}/cloturer")->assertForbidden();
        $this->actingAs($this->karim)->postJson("/sondages/{$sondage->id}/appliquer")->assertForbidden();
        $this->actingAs($this->karim)->deleteJson("/sondages/{$sondage->id}")->assertForbidden();

        $this->voter($this->karim, $sondage, [0])->assertOk();
        $this->actingAs($this->sara)->deleteJson("/sondages/{$sondage->id}")->assertOk()->assertJsonCount(0, 'sondages');
        $this->assertSame(0, DB::table('votes')->count());
    }

    // ----- SON-02 : voter -----

    public function test_en_vote_unique_le_nouveau_vote_remplace_l_ancien(): void
    {
        $sondage = $this->creerSondage();

        $this->voter($this->karim, $sondage, [0, 1])->assertJsonValidationErrors('options');
        $this->voter($this->karim, $sondage, [0])->assertOk();
        $this->voter($this->karim, $sondage, [1])->assertOk()
            ->assertJsonPath('sondages.0.nb_votants', 1)
            ->assertJsonCount(0, 'sondages.0.options.0.votants')
            ->assertJsonPath('sondages.0.options.1.choisie', true);

        $this->voter($this->karim, $sondage, [])->assertOk()->assertJsonPath('sondages.0.nb_votants', 0);
    }

    public function test_en_vote_multiple_on_choisit_plusieurs_options(): void
    {
        $sondage = $this->creerSondage(['choix_multiple' => true]);

        $this->voter($this->karim, $sondage, [0, 2])->assertOk()->assertJsonPath('sondages.0.nb_votants', 1);
        $this->voter($this->sara, $sondage, [2])->assertOk()
            ->assertJsonPath('sondages.0.nb_votants', 2)
            ->assertJsonCount(2, 'sondages.0.options.2.votants');
    }

    public function test_seuls_les_participants_confirmes_votent(): void
    {
        $sondage = $this->creerSondage();
        $adresse = "/evenements/{$this->evenement->id}/sondages";

        // Nadia voit les sondages, mais elle doit d'abord confirmer sa venue
        $this->actingAs($this->nadia)->getJson($adresse)->assertOk()->assertJsonPath('peut_voter', false);
        $this->voter($this->nadia, $sondage, [0])->assertForbidden();

        // Omar ne voit rien
        $this->actingAs($this->omar)->getJson($adresse)->assertForbidden();
        $this->voter($this->omar, $sondage, [0])->assertForbidden();
    }

    public function test_on_ne_vote_pas_pour_l_option_d_un_autre_sondage(): void
    {
        $premier = $this->creerSondage();
        $second = $this->creerSondage();

        $this->actingAs($this->karim)->putJson("/sondages/{$premier->id}/vote", ['options' => [$second->options[0]->id]])
            ->assertJsonValidationErrors('options');
    }

    // ----- SON-03 : clôturer et appliquer -----

    public function test_on_ne_vote_plus_apres_la_cloture(): void
    {
        $aLaMain = $this->creerSondage();
        $this->actingAs($this->sara)->postJson("/sondages/{$aLaMain->id}/cloturer")->assertOk()->assertJsonPath('sondages.0.ouvert', false);
        $this->voter($this->karim, $aLaMain, [0])->assertStatus(422);

        $parDate = $this->creerSondage(['date_cloture' => '2026-12-05T12:00']);
        $this->voter($this->karim, $parDate, [0])->assertOk();
        $this->travelTo('2026-12-05 12:01');
        $this->voter($this->karim, $parDate, [1])->assertStatus(422);
    }

    public function test_appliquer_la_date_gagnante_garde_la_duree_et_previent_les_invites(): void
    {
        $sondage = $this->creerSondage(['type' => 'date', 'options' => ['2027-01-15T20:00', '2027-01-16T20:00']]);
        $this->voter($this->karim, $sondage, [1])->assertOk();
        $adresse = "/sondages/{$sondage->id}/appliquer";
        $gagnante = ['option_id' => $sondage->options[1]->id];

        $this->actingAs($this->sara)->postJson($adresse, $gagnante)->assertStatus(422); // encore ouvert
        $this->postJson("/sondages/{$sondage->id}/cloturer")->assertOk();
        $this->postJson($adresse, ['option_id' => $sondage->options[0]->id])->assertStatus(422); // pas la gagnante

        $this->postJson($adresse, $gagnante)->assertOk()
            ->assertJsonPath('evenement.date_debut', '2027-01-16T20:00')
            ->assertJsonPath('evenement.date_fin', '2027-01-17T00:00')
            ->assertJsonPath('sondages.0.options.1.appliquee', true);
        Notification::assertSentTo($this->karim, EvenementModifie::class);

        $this->postJson($adresse, $gagnante)->assertStatus(422); // déjà appliquée
    }

    public function test_appliquer_un_lieu_ou_un_menu(): void
    {
        $lieu = $this->creerSondage(['type' => 'lieu', 'options' => ['Chez Karim', 'Au jardin']]);
        $this->voter($this->karim, $lieu, [0])->assertOk();
        $this->actingAs($this->sara)->postJson("/sondages/{$lieu->id}/cloturer")->assertOk();
        $this->postJson("/sondages/{$lieu->id}/appliquer", ['option_id' => $lieu->options[0]->id])->assertOk()
            ->assertJsonPath('evenement.lieu_nom', 'Chez Karim')
            ->assertJsonPath('evenement.lieu_adresse', null);

        $menu = $this->creerSondage();
        $this->voter($this->karim, $menu, [2])->assertOk();
        $this->actingAs($this->sara)->postJson("/sondages/{$menu->id}/cloturer")->assertOk();
        $this->postJson("/sondages/{$menu->id}/appliquer", ['option_id' => $menu->options[2]->id])->assertOk()
            ->assertJsonPath('evenement.description', 'Menu : Pastilla');
    }

    public function test_egalite_et_sondage_sans_vote(): void
    {
        $sansVote = $this->creerSondage();
        $this->postJson("/sondages/{$sansVote->id}/cloturer")->assertOk()->assertJsonPath('sondages.0.options.0.gagnante', false);
        $this->postJson("/sondages/{$sansVote->id}/appliquer", ['option_id' => $sansVote->options[0]->id])->assertStatus(422);

        $egalite = $this->creerSondage();
        $this->voter($this->karim, $egalite, [0])->assertOk();
        $this->voter($this->sara, $egalite, [1])->assertOk();
        $this->postJson("/sondages/{$egalite->id}/cloturer")->assertOk()
            ->assertJsonPath('sondages.0.options.0.gagnante', true)
            ->assertJsonPath('sondages.0.options.1.gagnante', true)
            ->assertJsonPath('sondages.0.options.2.gagnante', false);
    }

    public function test_l_export_des_donnees_contient_mes_votes(): void
    {
        $this->voter($this->karim, $this->creerSondage(), [1])->assertOk();

        $this->getJson('/profil/export')->assertOk()->assertJsonPath('votes.0.choix', 'Tajine');
    }

    public function test_un_evenement_annule_ne_change_plus(): void
    {
        $sondage = $this->creerSondage();
        $this->evenement->forceFill(['statut' => 'annule'])->save();

        $this->envoyer()->assertStatus(422);
        $this->voter($this->karim, $sondage, [0])->assertStatus(422);
    }
}
