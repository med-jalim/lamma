<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Evenement;
use App\Models\Invitation;
use App\Models\Utilisateur;
use App\Notifications\EvenementAnnule;
use App\Notifications\EvenementModifie;
use App\Notifications\VerificationEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Tests\TestCase;

/*
  Tests des e-mails envoyés aux invités (EVT-04 et O7) et de leur affichage.
  Notification::fake() : aucun e-mail n'est vraiment envoyé, on vérifie seulement qui l'aurait reçu.
*/
class EmailsTest extends TestCase
{
    use RefreshDatabase;

    private Utilisateur $organisateur;

    private Evenement $evenement;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();

        // On fixe « aujourd'hui » au 1er décembre 2026 : les dates de janvier 2027 restent dans le futur
        $this->travelTo('2026-12-01 10:00');

        $this->organisateur = Utilisateur::create(['nom' => 'Elazzaoui', 'prenom' => 'Nihad', 'email' => 'nihad@lamma.test', 'password' => 'MotDePasse1']);
        $this->organisateur->markEmailAsVerified();

        $categorie = Categorie::firstOrCreate(['libelle' => 'Anniversaire'], ['icone' => 'cake']);
        $id = $this->actingAs($this->organisateur)->postJson('/evenements', [
            'categorie_id' => $categorie->id,
            'titre' => 'Anniversaire de Sara',
            'date_debut' => '2027-01-10T19:00',
            'date_fin' => '2027-01-10T23:00',
            'lieu_nom' => 'Chez Sara',
            'max_accompagnants' => 2,
            'visibilite' => 'prive',
        ])->json('data.id');
        $this->actingAs($this->organisateur)->postJson("/evenements/$id/publier");
        $this->evenement = Evenement::find($id);
    }

    // Ajoute un invité à l'événement
    private function inviter(string $email, string $statut = 'sans_reponse'): Invitation
    {
        return Invitation::forceCreate([
            'evenement_id' => $this->evenement->id,
            'email' => $email,
            'jeton' => Str::random(40),
            'statut' => $statut,
        ]);
    }

    // Toutes les adresses qui ont reçu un e-mail de ce type
    private function destinataires(string $classe)
    {
        $adresses = collect();
        Notification::assertSentOnDemand($classe, function ($notification, $canaux, $destinataire) use ($adresses) {
            $adresses->push($destinataire->routes['mail']);

            return true;
        });

        return $adresses;
    }

    public function test_changer_la_date_previent_les_invites_sauf_ceux_qui_ont_refuse(): void
    {
        $this->inviter('sara@lamma.test', 'confirmee');
        $this->inviter('youssef@lamma.test', 'peut_etre');
        $this->inviter('nadia@lamma.test', 'declinee');

        $this->actingAs($this->organisateur)->putJson("/evenements/{$this->evenement->id}", [
            'categorie_id' => $this->evenement->categorie_id,
            'titre' => 'Anniversaire de Sara',
            'date_debut' => '2027-01-17T19:00',
            'date_fin' => '2027-01-17T23:00',
            'lieu_nom' => 'Chez Sara',
            'max_accompagnants' => 2,
            'visibilite' => 'prive',
        ])->assertOk();

        $adresses = $this->destinataires(EvenementModifie::class);
        $this->assertEqualsCanonicalizing(['sara@lamma.test', 'youssef@lamma.test'], $adresses->all());
    }

    public function test_changer_seulement_le_titre_n_envoie_rien(): void
    {
        $this->inviter('sara@lamma.test');

        $this->actingAs($this->organisateur)->putJson("/evenements/{$this->evenement->id}", [
            'categorie_id' => $this->evenement->categorie_id,
            'titre' => 'Les 30 ans de Sara',
            'date_debut' => '2027-01-10T19:00',
            'date_fin' => '2027-01-10T23:00',
            'lieu_nom' => 'Chez Sara',
            'max_accompagnants' => 2,
            'visibilite' => 'prive',
        ])->assertOk();

        Notification::assertNothingSent();
    }

    public function test_annuler_envoie_le_motif_aux_invites(): void
    {
        $this->inviter('sara@lamma.test', 'confirmee');

        $this->actingAs($this->organisateur)
            ->postJson("/evenements/{$this->evenement->id}/annuler", ['motif' => 'Sara est malade, on reporte.'])
            ->assertOk();

        $this->assertEquals(['sara@lamma.test'], $this->destinataires(EvenementAnnule::class)->all());
    }

    public function test_les_e_mails_s_affichent_avec_les_bonnes_informations(): void
    {
        $invitation = $this->inviter('sara@lamma.test');
        $this->evenement->motif_annulation = 'Sara est malade, on reporte.';

        $modifie = (string) (new EvenementModifie($this->evenement, $invitation))->toMail(null)->render();
        $this->assertStringContainsString('Anniversaire de Sara', $modifie);
        $this->assertStringContainsString('dimanche 10 janvier 2027 à 19h00', $modifie);
        $this->assertStringContainsString($invitation->lienPersonnel(), $modifie);

        $annule = (string) (new EvenementAnnule($this->evenement))->toMail(null)->render();
        $this->assertStringContainsString('Sara est malade, on reporte.', $annule);
        $this->assertStringContainsString('Nihad', $annule);

        $verification = (string) (new VerificationEmail)->toMail($this->organisateur)->render();
        $this->assertStringContainsString('Bienvenue, Nihad !', $verification);
    }
}
