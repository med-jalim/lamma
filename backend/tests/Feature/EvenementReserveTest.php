<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Evenement;
use App\Models\Groupe;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/*
  Tests automatiques de EVT-02 : un événement réservé à un groupe.
  Sara organise ; Karim est membre de « La famille » ; Omar n'en fait pas partie.
*/
class EvenementReserveTest extends TestCase
{
    use RefreshDatabase;

    private Utilisateur $sara;

    private Utilisateur $karim;

    private Utilisateur $omar;

    private Groupe $famille;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();

        $this->sara = $this->creerUtilisateur('sara@test.ma');
        $this->karim = $this->creerUtilisateur('karim@test.ma');
        $this->omar = $this->creerUtilisateur('omar@test.ma');
        $this->famille = $this->creerGroupe('La famille', [$this->sara, $this->karim]);
    }

    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => ucfirst(strtok($email, '@')), 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    private function creerGroupe(string $nom, array $membres): Groupe
    {
        $groupe = Groupe::create(['nom' => $nom]);
        $groupe->membres()->attach(collect($membres)->pluck('id'), ['role' => 'membre']);

        return $groupe;
    }

    private function donnees(array $changements = []): array
    {
        return array_merge([
            'categorie_id' => Categorie::firstOrCreate(['libelle' => 'Repas'], ['icone' => 'utensils'])->id,
            'titre' => 'Couscous du vendredi',
            'date_debut' => now()->addWeek()->format('Y-m-d\TH:i'),
            'date_fin' => now()->addWeek()->addHours(3)->format('Y-m-d\TH:i'),
            'lieu_nom' => 'Chez Sara',
            'max_accompagnants' => 0,
            'visibilite' => 'groupe',
            'groupe_id' => $this->famille->id,
        ], $changements);
    }

    // Sara crée l'événement, et le publie si on le demande
    private function creerEvenement(array $changements = [], bool $publier = true): Evenement
    {
        $id = $this->actingAs($this->sara)->postJson('/evenements', $this->donnees($changements))->assertCreated()->json('data.id');
        if ($publier) {
            $this->postJson('/evenements/'.$id.'/publier')->assertOk();
        }

        return Evenement::find($id);
    }

    public function test_il_faut_choisir_un_de_ses_groupes(): void
    {
        $autre = $this->creerGroupe('Les amis', [$this->omar]);

        $this->actingAs($this->sara)->postJson('/evenements', $this->donnees(['groupe_id' => null]))->assertJsonValidationErrors('groupe_id');
        $this->actingAs($this->sara)->postJson('/evenements', $this->donnees(['groupe_id' => $autre->id]))->assertJsonValidationErrors('groupe_id');
    }

    public function test_le_groupe_est_efface_si_l_evenement_n_est_plus_reserve(): void
    {
        $evenement = $this->creerEvenement();

        $this->actingAs($this->sara)->putJson('/evenements/'.$evenement->id, $this->donnees(['visibilite' => 'prive']))->assertOk();

        $this->assertNull($evenement->fresh()->groupe_id);
        $this->actingAs($this->karim)->getJson('/evenements/'.$evenement->id)->assertForbidden();
    }

    public function test_un_co_organisateur_hors_du_groupe_peut_modifier_l_evenement(): void
    {
        $evenement = $this->creerEvenement();
        $evenement->coOrganisateurs()->attach($this->omar->id);

        $this->actingAs($this->omar)->putJson('/evenements/'.$evenement->id, $this->donnees(['titre' => 'Nouveau titre']))->assertOk();

        $this->assertSame($this->famille->id, $evenement->fresh()->groupe_id);
    }

    public function test_seuls_les_membres_du_groupe_voient_l_evenement_publie(): void
    {
        $evenement = $this->creerEvenement(publier: false);

        // Brouillon : personne ne le voit, sauf l'organisatrice
        $this->actingAs($this->karim)->getJson('/evenements')->assertJsonCount(0, 'data');
        $this->actingAs($this->karim)->getJson('/evenements/'.$evenement->id)->assertForbidden();

        $this->actingAs($this->sara)->postJson('/evenements/'.$evenement->id.'/publier')->assertOk();

        $this->actingAs($this->karim)->getJson('/evenements?role=invite')->assertJsonCount(1, 'data');
        $this->actingAs($this->karim)->getJson('/evenements/'.$evenement->id)->assertOk()
            ->assertJsonPath('data.role', 'invite')
            ->assertJsonPath('data.groupe.nom', 'La famille')
            ->assertJsonPath('data.mon_invitation', null);
        // L'album et les échanges restent réservés aux personnes invitées
        $this->actingAs($this->karim)->getJson('/evenements/'.$evenement->id.'/medias')->assertForbidden();

        // Sara ne le voit pas dans « invité », et Omar ne le voit nulle part
        $this->actingAs($this->sara)->getJson('/evenements?role=invite')->assertJsonCount(0, 'data');
        $this->actingAs($this->omar)->getJson('/evenements')->assertJsonCount(0, 'data');
        $this->actingAs($this->omar)->getJson('/evenements/'.$evenement->id)->assertForbidden();
        // La page publique n'existe pas pour un événement réservé
        $this->getJson('/public/evenements/'.$evenement->fresh()->jeton_public)->assertNotFound();
    }

    public function test_les_membres_sont_prevenus_a_la_publication(): void
    {
        $this->creerEvenement();

        $this->assertSame('Sara propose « Couscous du vendredi » au groupe « La famille ».', $this->karim->notificationsRecues()->first()->contenu);
        $this->assertSame(0, $this->sara->notificationsRecues()->count());
        $this->assertSame(0, $this->omar->notificationsRecues()->count());
    }

    public function test_les_membres_sont_prevenus_si_l_evenement_publie_devient_reserve(): void
    {
        $evenement = $this->creerEvenement(['visibilite' => 'prive']);
        $this->assertSame(0, $this->karim->notificationsRecues()->count());

        $this->actingAs($this->sara)->putJson('/evenements/'.$evenement->id, $this->donnees())->assertOk();
        // Une autre modification ne prévient pas une deuxième fois
        $this->actingAs($this->sara)->putJson('/evenements/'.$evenement->id, $this->donnees(['titre' => 'Tajine']))->assertOk();

        $this->assertSame(1, $this->karim->notificationsRecues()->count());
    }

    public function test_un_membre_participe_sans_invitation(): void
    {
        $evenement = $this->creerEvenement();

        $jeton = $this->actingAs($this->karim)->postJson('/evenements/'.$evenement->id.'/participer')->assertCreated()->json('jeton');
        $this->putJson('/invitations/'.$jeton, ['reponse' => 'confirmee', 'nb_accompagnants' => 0])->assertOk();

        $this->assertTrue($evenement->estParticipantConfirme($this->karim));
        $this->assertSame(1, $evenement->placesOccupees());

        // Deuxième demande : la même invitation, pas une nouvelle
        $this->actingAs($this->karim)->postJson('/evenements/'.$evenement->id.'/participer')->assertJsonPath('jeton', $jeton);
        $this->assertSame(1, $evenement->invitations()->count());
    }

    public function test_les_autres_ne_peuvent_pas_participer(): void
    {
        $evenement = $this->creerEvenement();
        $this->actingAs($this->omar)->postJson('/evenements/'.$evenement->id.'/participer')->assertForbidden();
        $this->actingAs($this->sara)->postJson('/evenements/'.$evenement->id.'/participer')->assertForbidden();

        // Événement annulé : le membre le voit encore, mais ne peut plus répondre
        $this->actingAs($this->sara)->postJson('/evenements/'.$evenement->id.'/annuler', ['motif' => 'Il pleut beaucoup'])->assertOk();
        $this->actingAs($this->karim)->postJson('/evenements/'.$evenement->id.'/participer')->assertStatus(422);
    }

    public function test_quitter_le_groupe_cache_l_evenement_sauf_si_on_participe(): void
    {
        $evenement = $this->creerEvenement();
        $nadia = $this->creerUtilisateur('nadia@test.ma');
        $this->famille->membres()->attach($nadia->id, ['role' => 'membre']);
        $this->actingAs($this->karim)->postJson('/evenements/'.$evenement->id.'/participer')->assertCreated();

        $this->famille->membres()->detach([$this->karim->id, $nadia->id]);

        $this->actingAs($this->karim)->getJson('/evenements/'.$evenement->id)->assertOk();
        $this->actingAs($nadia)->getJson('/evenements/'.$evenement->id)->assertForbidden();
    }

    public function test_supprimer_le_groupe_rend_l_evenement_prive(): void
    {
        $evenement = $this->creerEvenement();

        $this->famille->delete();

        $this->assertSame('prive', $evenement->fresh()->visibilite);
        $this->assertNull($evenement->fresh()->groupe_id);
        $this->actingAs($this->karim)->getJson('/evenements/'.$evenement->id)->assertForbidden();
    }
}
