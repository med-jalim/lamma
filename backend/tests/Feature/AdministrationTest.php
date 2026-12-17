<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Commentaire;
use App\Models\EmailEnvoye;
use App\Models\Evenement;
use App\Models\Journal;
use App\Models\Signalement;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Tests\TestCase;

/*
  Tests automatiques de l'administration (ADM-01 à ADM-04).
  Amina est administratrice ; Sara organise un événement ; Karim y est invité.
*/
class AdministrationTest extends TestCase
{
    use RefreshDatabase;

    private Utilisateur $amina;

    private Utilisateur $sara;

    private Utilisateur $karim;

    private Evenement $evenement;

    protected function setUp(): void
    {
        parent::setUp();
        $this->amina = $this->creerUtilisateur('amina@test.ma');
        $this->amina->role = 'admin';
        $this->amina->save();
        $this->sara = $this->creerUtilisateur('sara@test.ma');
        $this->karim = $this->creerUtilisateur('karim@test.ma');

        $categorie = Categorie::firstOrCreate(['libelle' => 'Repas'], ['icone' => 'utensils']);
        $this->evenement = new Evenement(['categorie_id' => $categorie->id, 'titre' => 'Couscous', 'date_debut' => now()->addWeek(), 'lieu_nom' => 'Chez Sara']);
        $this->evenement->organisateur_id = $this->sara->id;
        $this->evenement->statut = 'publie';
        $this->evenement->save();
        $this->evenement->invitations()->forceCreate(['email' => 'karim@test.ma', 'jeton' => Str::random(40), 'statut' => 'confirmee', 'utilisateur_id' => $this->karim->id]);
    }

    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => ucfirst(strtok($email, '@')), 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    private function commentaireDeKarim(): Commentaire
    {
        $commentaire = new Commentaire(['contenu' => 'Un message déplacé']);
        $commentaire->evenement_id = $this->evenement->id;
        $commentaire->auteur_id = $this->karim->id;
        $commentaire->save();

        return $commentaire;
    }

    public function test_seuls_les_administrateurs_entrent(): void
    {
        $this->getJson('/admin/statistiques')->assertUnauthorized();
        $this->actingAs($this->sara)->getJson('/admin/statistiques')->assertForbidden();
        $this->actingAs($this->sara)->getJson('/admin/comptes')->assertForbidden();
        $this->actingAs($this->amina)->getJson('/admin/statistiques')->assertOk();
    }

    public function test_lister_et_chercher_les_comptes(): void
    {
        $this->actingAs($this->amina)->getJson('/admin/comptes')
            ->assertOk()->assertJsonPath('total', 3);

        $this->actingAs($this->amina)->getJson('/admin/comptes?recherche=kar')
            ->assertOk()->assertJsonPath('total', 1)->assertJsonPath('comptes.0.email', 'karim@test.ma');
    }

    public function test_suspendre_puis_reactiver_un_compte_avec_le_journal(): void
    {
        $this->karim->createToken('telephone');

        $this->actingAs($this->amina)->postJson("/admin/comptes/{$this->karim->id}/suspendre")->assertOk();
        $this->assertSame('suspendu', $this->karim->fresh()->statut_compte);
        $this->assertSame(0, $this->karim->tokens()->count()); // déconnecté partout

        // Il ne peut plus se connecter
        $this->postJson('/connexion', ['email' => 'karim@test.ma', 'password' => 'MotDePasse1'])->assertForbidden();

        $this->actingAs($this->amina)->postJson("/admin/comptes/{$this->karim->id}/reactiver")->assertOk();
        $this->assertSame('actif', $this->karim->fresh()->statut_compte);

        $this->assertSame(['compte_suspendu', 'compte_reactive'], Journal::orderBy('id')->pluck('action')->all());
        $this->assertSame($this->amina->id, Journal::first()->utilisateur_id);
    }

    public function test_un_administrateur_ne_peut_pas_agir_sur_lui_meme(): void
    {
        $this->actingAs($this->amina)->postJson("/admin/comptes/{$this->amina->id}/suspendre")->assertStatus(422);
        $this->actingAs($this->amina)->deleteJson("/admin/comptes/{$this->amina->id}")->assertStatus(422);
        $this->assertSame('actif', $this->amina->fresh()->statut_compte);
    }

    public function test_supprimer_un_compte_l_anonymise(): void
    {
        $this->actingAs($this->amina)->deleteJson("/admin/comptes/{$this->karim->id}")->assertOk();

        $karim = $this->karim->fresh();
        $this->assertSame('supprime', $karim->statut_compte);
        $this->assertStringEndsWith('@lamma.invalid', $karim->email);
        // Le journal garde qui était ce compte, l'action et l'administratrice
        $ligne = Journal::first();
        $this->assertSame('compte_supprime', $ligne->action);
        $this->assertStringContainsString('karim@test.ma', $ligne->objet);
        // Un compte supprimé n'apparaît plus dans la liste
        $this->actingAs($this->amina)->getJson('/admin/comptes')->assertJsonPath('total', 2);
    }

    public function test_masquer_un_commentaire_signale_ferme_tous_ses_signalements(): void
    {
        $commentaire = $this->commentaireDeKarim();
        $nadia = $this->creerUtilisateur('nadia@test.ma');
        foreach ([$this->sara, $nadia] as $auteur) {
            $signalement = new Signalement(['motif' => 'Insultant']);
            $signalement->auteur_id = $auteur->id;
            $signalement->commentaire_id = $commentaire->id;
            $signalement->save();
        }
        $premier = Signalement::first();

        $this->actingAs($this->amina)->getJson('/admin/signalements')
            ->assertOk()->assertJsonCount(2)->assertJsonPath('0.cible.type', 'commentaire');

        $this->actingAs($this->amina)->postJson("/admin/signalements/{$premier->id}/traiter", ['decision' => 'masquer'])->assertOk();

        $this->assertSame('masque', $commentaire->fresh()->statut);
        $this->assertSame(0, Signalement::where('statut', 'ouvert')->count()); // les deux sont fermés
        $this->assertSame($this->amina->id, $premier->fresh()->moderateur_id);
        $this->assertSame('contenu_masque', Journal::first()->action);

        // On ne traite pas deux fois
        $this->actingAs($this->amina)->postJson("/admin/signalements/{$premier->id}/traiter", ['decision' => 'rejeter'])->assertStatus(422);
    }

    public function test_rejeter_un_signalement_laisse_le_contenu(): void
    {
        $commentaire = $this->commentaireDeKarim();
        $signalement = new Signalement(['motif' => 'Je ne suis pas d\'accord']);
        $signalement->auteur_id = $this->sara->id;
        $signalement->commentaire_id = $commentaire->id;
        $signalement->save();

        $this->actingAs($this->amina)->postJson("/admin/signalements/{$signalement->id}/traiter", ['decision' => 'rejeter'])->assertOk();

        $this->assertSame('publie', $commentaire->fresh()->statut);
        $this->assertSame('rejete', $signalement->fresh()->statut);
        $this->assertSame('signalement_rejete', Journal::first()->action);
    }

    public function test_un_invite_signale_un_evenement_et_l_administrateur_le_retire(): void
    {
        // L'organisatrice ne signale pas son propre événement
        $this->actingAs($this->sara)->postJson("/evenements/{$this->evenement->id}/signaler", ['motif' => 'Test'])->assertStatus(422);

        $this->actingAs($this->karim)->postJson("/evenements/{$this->evenement->id}/signaler", ['motif' => 'Arnaque'])->assertCreated();
        $this->actingAs($this->karim)->postJson("/evenements/{$this->evenement->id}/signaler", ['motif' => 'Arnaque'])->assertStatus(422);

        $signalement = Signalement::first();
        $this->actingAs($this->amina)->postJson("/admin/signalements/{$signalement->id}/traiter", ['decision' => 'masquer'])->assertOk();

        $this->assertSame('annule', $this->evenement->fresh()->statut);
    }

    public function test_les_statistiques_et_les_emails_envoyes(): void
    {
        // Un vrai e-mail part (le faux « Notification::fake » n'est pas actif ici) : il est compté
        $this->postJson('/mot-de-passe/oublie', ['email' => 'sara@test.ma'])->assertOk();
        $this->assertSame(1, EmailEnvoye::count());

        $this->actingAs($this->amina)->getJson('/admin/statistiques')
            ->assertOk()
            ->assertJsonPath('inscriptions.total', 3)
            ->assertJsonPath('evenements.total', 1)
            ->assertJsonPath('evenements.par_statut.publie', 1)
            ->assertJsonPath('emails.total', 1)
            ->assertJsonCount(8, 'inscriptions.par_semaine');
    }

    public function test_le_journal_garde_les_actions_sensibles_de_chacun(): void
    {
        Notification::fake();
        $this->actingAs($this->karim)->getJson('/profil/export')->assertOk();

        $this->actingAs($this->amina)->getJson('/admin/journal')
            ->assertOk()->assertJsonPath('0.action', 'donnees_exportees')->assertJsonPath('0.par.prenom', 'Karim');
    }

    public function test_donner_le_role_admin_depuis_le_serveur(): void
    {
        $this->artisan('lamma:admin', ['email' => 'sara@test.ma'])->assertSuccessful();
        $this->assertTrue($this->sara->fresh()->estAdmin());

        $this->artisan('lamma:admin', ['email' => 'personne@test.ma'])->assertFailed();
    }
}
