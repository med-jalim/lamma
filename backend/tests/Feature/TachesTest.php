<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Evenement;
use App\Models\Tache;
use App\Models\Utilisateur;
use App\Notifications\RappelTache;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/*
  Tests automatiques du module Tâches (TAC-01 à TAC-05).
  Sara organise, Omar est invité (il a un compte), Karim n'a rien à voir avec l'événement.
*/
class TachesTest extends TestCase
{
    use RefreshDatabase;

    private Utilisateur $sara;

    private Utilisateur $omar;

    private Evenement $evenement;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        $this->travelTo('2026-12-01 10:00');

        $categorie = Categorie::firstOrCreate(['libelle' => 'Anniversaire'], ['icone' => 'cake']);
        $categorie->modelesTaches()->firstOrCreate(['titre' => 'Commander le gâteau']);
        $categorie->modelesTaches()->firstOrCreate(['titre' => 'Acheter les bougies']);

        $this->sara = $this->creerUtilisateur('sara@test.ma');
        $this->omar = $this->creerUtilisateur('omar@test.ma');

        // Un événement publié de Sara, auquel Omar est invité
        $id = $this->actingAs($this->sara)->postJson('/evenements', [
            'categorie_id' => $categorie->id, 'titre' => 'Anniversaire de Sara',
            'date_debut' => '2027-01-10T19:00', 'date_fin' => '2027-01-10T23:00',
            'lieu_nom' => 'Chez Sara', 'capacite' => 20, 'max_accompagnants' => 2, 'visibilite' => 'prive',
        ])->assertCreated()->json('data.id');
        $this->actingAs($this->sara)->postJson("/evenements/{$id}/publier")->assertOk();
        $this->actingAs($this->sara)->postJson("/evenements/{$id}/invitations", ['emails' => ['omar@test.ma']])->assertCreated();
        $this->evenement = Evenement::find($id);
    }

    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => 'Personne', 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    private function creerTache(array $donnees = []): Tache
    {
        return $this->evenement->taches()->create(array_merge(['titre' => 'Apporter le dessert', 'priorite' => 'normale'], $donnees));
    }

    // ----- TAC-01 : créer -----

    public function test_l_organisateur_cree_une_tache_confiee_a_un_invite(): void
    {
        $this->actingAs($this->sara)->postJson("/evenements/{$this->evenement->id}/taches", [
            'titre' => 'Acheter les boissons', 'priorite' => 'haute',
            'echeance' => '2027-01-09T18:00', 'responsable_id' => $this->omar->id,
        ])
            ->assertCreated()
            ->assertJsonPath('taches.0.titre', 'Acheter les boissons')
            ->assertJsonPath('taches.0.responsable.id', $this->omar->id)
            ->assertJsonPath('taches.0.statut', 'a_faire');
    }

    public function test_on_ne_confie_pas_une_tache_a_un_inconnu(): void
    {
        $karim = $this->creerUtilisateur('karim@test.ma');

        $this->actingAs($this->sara)->postJson("/evenements/{$this->evenement->id}/taches", [
            'titre' => 'Acheter les boissons', 'priorite' => 'normale', 'responsable_id' => $karim->id,
        ])->assertJsonValidationErrors('responsable_id');
    }

    public function test_un_invite_ne_peut_pas_creer_de_tache(): void
    {
        $this->actingAs($this->omar)
            ->postJson("/evenements/{$this->evenement->id}/taches", ['titre' => 'Test', 'priorite' => 'normale'])
            ->assertForbidden();
    }

    public function test_un_inconnu_ne_voit_pas_les_taches(): void
    {
        $karim = $this->creerUtilisateur('karim@test.ma');

        $this->actingAs($karim)->getJson("/evenements/{$this->evenement->id}/taches")->assertForbidden();
    }

    // ----- TAC-02 : s'attribuer une tâche libre -----

    public function test_un_invite_prend_une_tache_libre_puis_la_rend(): void
    {
        $tache = $this->creerTache();

        $this->actingAs($this->omar)->postJson("/taches/{$tache->id}/prendre")
            ->assertOk()
            ->assertJsonPath('taches.0.est_a_moi', true);

        $this->actingAs($this->omar)->postJson("/taches/{$tache->id}/liberer")->assertOk();
        $this->assertNull($tache->fresh()->responsable_id);
    }

    public function test_on_ne_prend_pas_une_tache_deja_prise(): void
    {
        $tache = $this->creerTache(['responsable_id' => $this->sara->id]);

        $this->actingAs($this->omar)->postJson("/taches/{$tache->id}/prendre")->assertForbidden();
    }

    // ----- TAC-03 : statuts -----

    public function test_le_responsable_fait_avancer_sa_tache(): void
    {
        $tache = $this->creerTache(['responsable_id' => $this->omar->id]);

        $this->actingAs($this->omar)->patchJson("/taches/{$tache->id}/statut", ['statut' => 'terminee'])
            ->assertOk()
            ->assertJsonPath('taches.0.statut', 'terminee');
    }

    public function test_un_invite_ne_change_pas_la_tache_d_un_autre(): void
    {
        $tache = $this->creerTache(['responsable_id' => $this->sara->id]);

        $this->actingAs($this->omar)->patchJson("/taches/{$tache->id}/statut", ['statut' => 'terminee'])->assertForbidden();
    }

    public function test_plus_de_changement_apres_l_annulation_de_l_evenement(): void
    {
        $tache = $this->creerTache();
        $this->actingAs($this->sara)->postJson("/evenements/{$this->evenement->id}/annuler", ['motif' => 'Il va pleuvoir']);

        $this->actingAs($this->sara)->patchJson("/taches/{$tache->id}/statut", ['statut' => 'terminee'])->assertStatus(422);
    }

    // ----- TAC-04 : rappel -----

    public function test_rappel_au_responsable_la_veille_une_seule_fois(): void
    {
        $this->creerTache(['responsable_id' => $this->omar->id, 'echeance' => '2026-12-02 09:00']); // dans 23 h
        $this->creerTache(['responsable_id' => $this->omar->id, 'echeance' => '2026-12-05 09:00']); // trop loin
        $this->creerTache(['responsable_id' => $this->omar->id, 'echeance' => '2026-12-02 09:00', 'statut' => 'terminee']); // déjà faite

        $this->artisan('taches:rappels')->assertSuccessful();
        $this->artisan('taches:rappels')->assertSuccessful(); // l'heure suivante : pas de doublon

        Notification::assertSentToTimes($this->omar, RappelTache::class, 1);
    }

    // ----- TAC-05 : modèles -----

    public function test_ajouter_les_taches_d_un_modele_sans_doublon(): void
    {
        $this->creerTache(['titre' => 'Commander le gâteau']); // déjà là

        $this->actingAs($this->sara)
            ->postJson("/evenements/{$this->evenement->id}/taches/modele", ['categorie_id' => Categorie::first()->id])
            ->assertCreated();

        // Chaque tâche du modèle est là, et « Commander le gâteau » n'a pas été ajoutée une 2e fois
        $this->assertSame(Categorie::first()->modelesTaches()->count(), $this->evenement->taches()->count());
        $this->assertSame(1, $this->evenement->taches()->where('titre', 'Commander le gâteau')->count());
    }

    public function test_la_liste_des_modeles(): void
    {
        $this->actingAs($this->omar)->getJson('/modeles-taches')
            ->assertOk()
            ->assertJsonPath('0.libelle', 'Anniversaire')
            ->assertJsonCount(Categorie::first()->modelesTaches()->count(), '0.taches');
    }
}
