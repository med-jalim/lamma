<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Evenement;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/*
  Tests automatiques du module Événements (EVT-01 à EVT-09).
  actingAs($utilisateur) : le test agit comme si cet utilisateur était connecté.
*/
class EvenementsTest extends TestCase
{
    use RefreshDatabase;

    private Categorie $categorie;

    protected function setUp(): void
    {
        parent::setUp();
        $this->categorie = Categorie::create(['libelle' => 'Anniversaire', 'icone' => 'cake']);
    }

    // Crée un utilisateur vérifié
    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => 'Personne', 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    // Données d'un événement complet (prêt à être publié)
    private function donneesCompletes(array $changements = []): array
    {
        return array_merge([
            'categorie_id' => $this->categorie->id,
            'titre' => 'Anniversaire de Sara',
            'date_debut' => '2027-01-10T19:00',
            'date_fin' => '2027-01-10T23:00',
            'lieu_nom' => 'Chez Sara',
            'capacite' => 20,
            'max_accompagnants' => 2,
            'visibilite' => 'lien',
        ], $changements);
    }

    // Crée un événement via l'API et renvoie son id
    private function creerEvenement(Utilisateur $organisateur, array $changements = []): int
    {
        return $this->actingAs($organisateur)
            ->postJson('/api/evenements', $this->donneesCompletes($changements))
            ->json('data.id');
    }

    // ----- EVT-01 : création -----

    public function test_un_evenement_cree_est_un_brouillon(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');

        $reponse = $this->actingAs($sara)->postJson('/api/evenements', $this->donneesCompletes());

        $reponse->assertCreated()
            ->assertJsonPath('data.statut', 'brouillon')
            ->assertJsonPath('data.role', 'organisateur')
            ->assertJsonPath('data.date_debut', '2027-01-10T19:00');
    }

    public function test_un_brouillon_peut_etre_incomplet(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');

        $this->actingAs($sara)->postJson('/api/evenements', [
            'categorie_id' => $this->categorie->id,
            'titre' => 'Idée de sortie',
            'max_accompagnants' => 0,
            'visibilite' => 'prive',
        ])->assertCreated();
    }

    public function test_la_fin_doit_etre_apres_le_debut(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');

        $this->actingAs($sara)
            ->postJson('/api/evenements', $this->donneesCompletes(['date_fin' => '2027-01-10T18:00']))
            ->assertStatus(422)->assertJsonValidationErrors('date_fin');
    }

    public function test_il_faut_etre_connecte(): void
    {
        $this->postJson('/api/evenements', $this->donneesCompletes())->assertUnauthorized();
    }

    // ----- EVT-03 / O4 : publication -----

    public function test_publier_un_evenement_complet_cree_le_lien_public(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $id = $this->creerEvenement($sara);

        $reponse = $this->actingAs($sara)->postJson("/api/evenements/$id/publier");

        $reponse->assertOk()->assertJsonPath('data.statut', 'publie');
        $this->assertEquals(40, strlen($reponse->json('data.jeton_public')));
    }

    public function test_publier_un_evenement_incomplet_est_refuse(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $id = $this->creerEvenement($sara, ['lieu_nom' => null, 'date_fin' => null]);

        $this->actingAs($sara)->postJson("/api/evenements/$id/publier")
            ->assertStatus(422)
            ->assertJsonPath('message', 'Pour publier, ajoutez : la date de fin, le lieu.');
    }

    // ----- Droits (policy) -----

    public function test_un_inconnu_ne_peut_ni_voir_ni_modifier(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $inconnu = $this->creerUtilisateur('inconnu@test.ma');
        $id = $this->creerEvenement($sara);

        $this->actingAs($inconnu)->getJson("/api/evenements/$id")->assertForbidden();
        $this->actingAs($inconnu)->putJson("/api/evenements/$id", $this->donneesCompletes())->assertForbidden();
    }

    // ----- EVT-04 : modification -----

    public function test_l_organisateur_modifie_son_evenement(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $id = $this->creerEvenement($sara);

        $this->actingAs($sara)
            ->putJson("/api/evenements/$id", $this->donneesCompletes(['titre' => 'Nouveau titre']))
            ->assertOk()->assertJsonPath('data.titre', 'Nouveau titre');
    }

    // ----- EVT-05 : annulation -----

    public function test_annuler_demande_un_motif_et_un_evenement_publie(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $id = $this->creerEvenement($sara);

        // Un brouillon ne s'annule pas (il se supprime)
        $this->actingAs($sara)->postJson("/api/evenements/$id/annuler", ['motif' => 'Il va pleuvoir'])->assertStatus(422);

        $this->actingAs($sara)->postJson("/api/evenements/$id/publier");
        $this->actingAs($sara)->postJson("/api/evenements/$id/annuler", [])->assertJsonValidationErrors('motif');
        $this->actingAs($sara)->postJson("/api/evenements/$id/annuler", ['motif' => 'Il va pleuvoir'])
            ->assertOk()->assertJsonPath('data.statut', 'annule');
    }

    // ----- EVT-06 : suppression d'un brouillon -----

    public function test_supprimer_un_brouillon_est_une_suppression_logique(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $id = $this->creerEvenement($sara);

        $this->actingAs($sara)->deleteJson("/api/evenements/$id")->assertOk();

        $this->assertSoftDeleted('evenements', ['id' => $id]);
    }

    public function test_un_evenement_publie_ne_peut_pas_etre_supprime(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $id = $this->creerEvenement($sara);
        $this->actingAs($sara)->postJson("/api/evenements/$id/publier");

        $this->actingAs($sara)->deleteJson("/api/evenements/$id")->assertStatus(422);
    }

    // ----- EVT-07 : co-organisateurs -----

    public function test_un_co_organisateur_peut_modifier_mais_pas_supprimer(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $youssef = $this->creerUtilisateur('youssef@test.ma');
        $id = $this->creerEvenement($sara);

        $this->actingAs($sara)->postJson("/api/evenements/$id/co-organisateurs", ['email' => 'youssef@test.ma'])->assertCreated();

        $this->actingAs($youssef)->getJson("/api/evenements/$id")->assertOk()->assertJsonPath('data.role', 'co_organisateur');
        $this->actingAs($youssef)->putJson("/api/evenements/$id", $this->donneesCompletes())->assertOk();
        $this->actingAs($youssef)->deleteJson("/api/evenements/$id")->assertForbidden();
    }

    public function test_un_co_organisateur_doit_avoir_un_compte(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $id = $this->creerEvenement($sara);

        $this->actingAs($sara)->postJson("/api/evenements/$id/co-organisateurs", ['email' => 'personne@test.ma'])
            ->assertJsonValidationErrors('email');
    }

    // ----- EVT-08 : page publique -----

    public function test_page_publique_seulement_pour_un_evenement_sur_lien_publie(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $idLien = $this->creerEvenement($sara);
        $idPrive = $this->creerEvenement($sara, ['visibilite' => 'prive']);
        $jetonLien = $this->actingAs($sara)->postJson("/api/evenements/$idLien/publier")->json('data.jeton_public');
        $jetonPrive = $this->actingAs($sara)->postJson("/api/evenements/$idPrive/publier")->json('data.jeton_public');

        $this->app['auth']->forgetGuards(); // on continue comme un visiteur sans compte
        $this->getJson("/api/public/evenements/$jetonLien")->assertOk()
            ->assertJsonPath('titre', 'Anniversaire de Sara')
            ->assertJsonMissingPath('jeton_public');
        $this->getJson("/api/public/evenements/$jetonPrive")->assertNotFound();
        $this->getJson('/api/public/evenements/faux-jeton')->assertNotFound();
    }

    // ----- EVT-09 : liste, filtres et tri -----

    public function test_la_liste_ne_montre_que_mes_evenements_et_se_filtre(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $autre = $this->creerUtilisateur('autre@test.ma');
        $this->creerEvenement($sara, ['titre' => 'Repas du vendredi']);
        $idPublie = $this->creerEvenement($sara, ['titre' => 'Voyage à Chefchaouen']);
        $this->actingAs($sara)->postJson("/api/evenements/$idPublie/publier");
        $this->creerEvenement($autre, ['titre' => 'Pas à moi']);

        $this->actingAs($sara)->getJson('/api/evenements')->assertJsonCount(2, 'data');
        $this->actingAs($sara)->getJson('/api/evenements?statut=publie')->assertJsonCount(1, 'data');
        $this->actingAs($sara)->getJson('/api/evenements?recherche=repas')
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.titre', 'Repas du vendredi');
    }

    // ----- O5, O6, O8 : statuts automatiques -----

    public function test_la_commande_met_a_jour_les_statuts_selon_les_dates(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $id = $this->creerEvenement($sara, ['date_debut' => now()->subHour()->format('Y-m-d\TH:i'), 'date_fin' => now()->addHour()->format('Y-m-d\TH:i')]);
        $this->actingAs($sara)->postJson("/api/evenements/$id/publier");

        $this->artisan('evenements:statuts')->assertSuccessful();
        $this->assertEquals('en_cours', Evenement::find($id)->statut);

        $this->travel(2)->hours(); // on avance le temps de 2 heures
        $this->artisan('evenements:statuts');
        $this->assertEquals('termine', Evenement::find($id)->statut);

        $this->travel(91)->days();
        $this->artisan('evenements:statuts');
        $this->assertEquals('archive', Evenement::find($id)->statut);
    }
}
