<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Evenement;
use App\Models\Invitation;
use App\Models\Utilisateur;
use App\Notifications\InvitationRecue;
use App\Notifications\PlaceLiberee;
use App\Notifications\RelanceInvitation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Notifications\Channels\MailChannel;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/*
  Tests automatiques du module Invitations (INV-01 à INV-08).
  Notification::fake() : les e-mails ne partent pas, on vérifie seulement qu'ils auraient été envoyés.
*/
class InvitationsTest extends TestCase
{
    use RefreshDatabase;

    private Utilisateur $sara;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();

        // « Aujourd'hui » est fixé au 1er décembre 2026
        $this->travelTo('2026-12-01 10:00');

        Categorie::firstOrCreate(['libelle' => 'Anniversaire'], ['icone' => 'cake']);
        $this->sara = $this->creerUtilisateur('sara@test.ma');
    }

    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => 'Personne', 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    // Crée un événement de Sara via l'API ; publié par défaut
    private function creerEvenement(array $changements = [], bool $publier = true): Evenement
    {
        $id = $this->actingAs($this->sara)->postJson('/evenements', array_merge([
            'categorie_id' => Categorie::first()->id,
            'titre' => 'Anniversaire de Sara',
            'date_debut' => '2027-01-10T19:00',
            'date_fin' => '2027-01-10T23:00',
            'lieu_nom' => 'Chez Sara',
            'capacite' => 20,
            'max_accompagnants' => 2,
            'visibilite' => 'prive',
        ], $changements))->json('data.id');

        if ($publier) {
            $this->actingAs($this->sara)->postJson("/evenements/{$id}/publier")->assertOk();
        }

        return Evenement::find($id);
    }

    // Invite des adresses et renvoie les invitations créées, dans l'ordre
    private function inviter(Evenement $evenement, array $emails)
    {
        $this->actingAs($this->sara)->postJson("/evenements/{$evenement->id}/invitations", ['emails' => $emails])->assertCreated();

        return $evenement->invitations()->orderBy('id')->get();
    }

    // Répond à une invitation avec son lien personnel, sans être connecté
    private function repondre(Invitation $invitation, string $reponse, int $accompagnants = 0)
    {
        auth()->forgetGuards(); // l'invité n'a pas de compte : aucune session

        return $this->putJson("/invitations/{$invitation->jeton}", ['reponse' => $reponse, 'nb_accompagnants' => $accompagnants]);
    }

    // ----- INV-01 et INV-02 : inviter et envoyer l'e-mail -----

    public function test_inviter_plusieurs_adresses_envoie_un_email_a_chacune(): void
    {
        $evenement = $this->creerEvenement();

        $reponse = $this->actingAs($this->sara)->postJson("/evenements/{$evenement->id}/invitations", [
            'emails' => ['omar@test.ma', 'AMINA@test.ma ', 'omar@test.ma'], // doublon et majuscules
        ]);

        $reponse->assertCreated()
            // le doublon de la même liste est simplement retiré : il n'était pas « déjà invité »
            ->assertJsonPath('message', '2 invitations envoyées.')
            ->assertJsonPath('compteurs.sans_reponse', 2)
            ->assertJsonMissingPath('invitations.0.jeton'); // le lien secret n'est jamais renvoyé
        $this->assertDatabaseHas('invitations', ['email' => 'amina@test.ma']);
        Notification::assertSentTimes(InvitationRecue::class, 2);
    }

    public function test_une_adresse_deja_invitee_ne_recoit_pas_un_deuxieme_email(): void
    {
        $evenement = $this->creerEvenement();
        $this->inviter($evenement, ['omar@test.ma']);

        $this->actingAs($this->sara)->postJson("/evenements/{$evenement->id}/invitations", ['emails' => ['omar@test.ma']])
            ->assertJsonPath('message', '0 invitations envoyées (1 adresse était déjà invitée).');

        $this->assertSame(1, $evenement->invitations()->count());
        Notification::assertSentTimes(InvitationRecue::class, 1);
    }

    public function test_on_ne_peut_pas_inviter_avant_de_publier(): void
    {
        $brouillon = $this->creerEvenement(publier: false);

        $this->actingAs($this->sara)
            ->postJson("/evenements/{$brouillon->id}/invitations", ['emails' => ['omar@test.ma']])
            ->assertStatus(422);
    }

    public function test_un_inconnu_ne_peut_pas_inviter(): void
    {
        $evenement = $this->creerEvenement();
        $omar = $this->creerUtilisateur('omar@test.ma');

        $this->actingAs($omar)
            ->postJson("/evenements/{$evenement->id}/invitations", ['emails' => ['pirate@test.ma']])
            ->assertForbidden();
    }

    // ----- INV-03 à INV-05 : répondre sans compte -----

    public function test_l_invite_repond_sans_compte_avec_son_lien(): void
    {
        $evenement = $this->creerEvenement();
        $invitation = $this->inviter($evenement, ['omar@test.ma'])->first();

        $this->getJson("/invitations/{$invitation->jeton}")
            ->assertOk()
            ->assertJsonPath('evenement.titre', 'Anniversaire de Sara')
            ->assertJsonPath('invitation.statut', 'sans_reponse')
            ->assertJsonPath('a_un_compte', false);

        $this->putJson("/invitations/{$invitation->jeton}", ['reponse' => 'confirmee', 'nb_accompagnants' => 2, 'regime' => 'Végétarien'])
            ->assertOk()
            ->assertJsonPath('invitation.statut', 'confirmee')
            ->assertJsonPath('invitation.regime', 'Végétarien');

        $this->assertSame(3, $evenement->placesOccupees()); // Omar + 2 accompagnants
    }

    public function test_un_faux_lien_renvoie_404(): void
    {
        $this->getJson('/invitations/'.str_repeat('a', 64))->assertNotFound();
    }

    public function test_pas_plus_d_accompagnants_que_la_limite(): void
    {
        $evenement = $this->creerEvenement(['max_accompagnants' => 1]);
        $invitation = $this->inviter($evenement, ['omar@test.ma'])->first();

        $this->repondre($invitation, 'confirmee', 3)
            ->assertStatus(422)
            ->assertJsonValidationErrors('nb_accompagnants');
    }

    public function test_on_ne_repond_plus_a_un_evenement_annule(): void
    {
        $evenement = $this->creerEvenement();
        $invitation = $this->inviter($evenement, ['omar@test.ma'])->first();
        $this->actingAs($this->sara)->postJson("/evenements/{$evenement->id}/annuler", ['motif' => 'Il va pleuvoir']);

        $this->repondre($invitation, 'confirmee')->assertStatus(422);
    }

    // ----- INV-07 : liste d'attente -----

    public function test_quand_c_est_complet_on_passe_en_liste_d_attente_puis_on_est_promu(): void
    {
        $evenement = $this->creerEvenement(['capacite' => 2]);
        [$omar, $amina, $youssef] = $this->inviter($evenement, ['omar@test.ma', 'amina@test.ma', 'youssef@test.ma']);

        $this->repondre($omar, 'confirmee')->assertJsonPath('invitation.statut', 'confirmee');
        $this->repondre($amina, 'confirmee')->assertJsonPath('invitation.statut', 'confirmee');
        $this->repondre($youssef, 'confirmee')->assertJsonPath('invitation.statut', 'liste_attente'); // plus de place

        // Omar ne vient plus : sa place revient à Youssef, qui est prévenu
        $this->repondre($omar, 'declinee');

        $this->assertSame('confirmee', $youssef->fresh()->statut);
        Notification::assertSentTimes(PlaceLiberee::class, 1);
    }

    public function test_un_groupe_trop_grand_attend_sans_que_les_suivants_passent_devant(): void
    {
        $evenement = $this->creerEvenement(['capacite' => 3]);
        [$omar, $amina, $youssef] = $this->inviter($evenement, ['omar@test.ma', 'amina@test.ma', 'youssef@test.ma']);

        $this->repondre($omar, 'confirmee', 2);   // 3 places : complet
        $this->repondre($amina, 'confirmee', 2);  // attend (3 places)
        $this->repondre($youssef, 'confirmee');   // attend (1 place), derrière Amina

        // Omar vient seul : 2 places se libèrent. Amina en veut 3 : elle reste première, Youssef attend derrière elle.
        $this->repondre($omar, 'confirmee', 0);

        $this->assertSame('liste_attente', $amina->fresh()->statut);
        $this->assertSame('liste_attente', $youssef->fresh()->statut);
    }

    // ----- INV-08 : compteurs -----

    public function test_ajouter_un_accompagnant_sans_place_ne_fait_pas_perdre_la_sienne(): void
    {
        $evenement = $this->creerEvenement(['capacite' => 2]);
        [$omar, $nihad] = $this->inviter($evenement, ['omar@test.ma', 'nihad@test.ma']);
        $this->repondre($omar, 'confirmee')->assertOk();
        $this->repondre($nihad, 'confirmee')->assertOk();

        $this->repondre($omar, 'confirmee', 1)->assertJsonValidationErrors('nb_accompagnants');

        $this->assertSame('confirmee', $omar->fresh()->statut);
        $this->assertSame(0, $omar->fresh()->nb_accompagnants);
    }

    public function test_l_organisateur_relance_un_invite_sans_reponse(): void
    {
        $evenement = $this->creerEvenement();
        [$omar] = $this->inviter($evenement, ['omar@test.ma']);
        $adresse = "/evenements/{$evenement->id}/invitations/{$omar->id}/relancer";

        $this->actingAs($this->sara)->postJson($adresse)->assertStatus(422); // l'invitation vient de partir

        $this->travel(2)->hours();
        $this->actingAs($this->creerUtilisateur('autre@test.ma'))->postJson($adresse)->assertForbidden();
        $this->actingAs($this->sara)->postJson($adresse)->assertOk()->assertJsonPath('invitations.0.peut_etre_relancee', false);
        Notification::assertSentOnDemandTimes(RelanceInvitation::class, 1);

        // Il a répondu : plus de relance possible
        $this->travel(2)->hours();
        $this->repondre($omar, 'declinee')->assertOk();
        $this->actingAs($this->sara)->postJson($adresse)->assertStatus(422);
    }

    public function test_les_compteurs_de_l_organisateur(): void
    {
        $evenement = $this->creerEvenement();
        [$omar, $amina] = $this->inviter($evenement, ['omar@test.ma', 'amina@test.ma', 'youssef@test.ma']);
        $this->repondre($omar, 'confirmee', 1);
        $this->repondre($amina, 'peut_etre');

        $this->actingAs($this->sara)->getJson("/evenements/{$evenement->id}/invitations")
            ->assertOk()
            ->assertJsonPath('compteurs.confirmee', 1)
            ->assertJsonPath('compteurs.peut_etre', 1)
            ->assertJsonPath('compteurs.sans_reponse', 1)
            ->assertJsonPath('places_occupees', 2);
    }

    public function test_un_invite_connecte_voit_le_lien_de_sa_propre_invitation(): void
    {
        $evenement = $this->creerEvenement();
        $omar = $this->creerUtilisateur('omar@test.ma');
        $invitation = $this->inviter($evenement, ['omar@test.ma'])->first();

        $this->actingAs($omar)->getJson("/evenements/{$evenement->id}")
            ->assertOk()
            ->assertJsonPath('data.role', 'invite')
            ->assertJsonPath('data.mon_invitation.jeton', $invitation->jeton);
    }

    // ----- INV-06 : relances -----

    public function test_relance_7_jours_avant_une_seule_fois_par_jour(): void
    {
        $evenement = $this->creerEvenement(['date_debut' => '2026-12-08T19:00', 'date_fin' => '2026-12-08T23:00']);
        [$omar, $amina] = $this->inviter($evenement, ['omar@test.ma', 'amina@test.ma']);
        $this->repondre($amina, 'confirmee'); // Amina a répondu : pas de relance

        $this->artisan('invitations:relances')->assertSuccessful();
        $this->artisan('invitations:relances')->assertSuccessful(); // deuxième lancement le même jour

        Notification::assertSentTimes(RelanceInvitation::class, 1);
        Notification::assertSentTo(new AnonymousNotifiable, RelanceInvitation::class,
            fn ($notification, $canaux, $destinataire) => $destinataire->routes['mail'] === 'omar@test.ma');
    }

    public function test_pas_de_relance_si_l_organisateur_les_a_coupees(): void
    {
        $evenement = $this->creerEvenement(['date_debut' => '2026-12-08T19:00', 'date_fin' => '2026-12-08T23:00', 'relances_actives' => false]);
        $this->inviter($evenement, ['omar@test.ma']);

        $this->artisan('invitations:relances');

        Notification::assertNotSentTo(new AnonymousNotifiable, RelanceInvitation::class);
    }

    // L'invité reconnaît la personne qui l'invite, et l'e-mail existe aussi en texte simple (mieux vu par Gmail)
    public function test_l_invitation_part_au_nom_de_l_organisateur_avec_une_version_texte(): void
    {
        config(['mail.default' => 'array']);
        $evenement = $this->creerEvenement(['titre' => "L'anniversaire d'Ali"]);
        $invitation = $this->inviter($evenement, ['ami@test.ma'])->first();

        foreach ([InvitationRecue::class, RelanceInvitation::class] as $classe) {
            app(MailChannel::class)->send(
                (new AnonymousNotifiable)->route('mail', 'ami@test.ma'),
                tap(new $classe($evenement, $invitation), fn ($notification) => $notification->id = 'test'),
            );
            $email = app('mailer')->getSymfonyTransport()->messages()->last()->getOriginalMessage();

            $this->assertSame($evenement->organisateur->prenom.' via Lamma', $email->getFrom()[0]->getName());
            $this->assertStringContainsString('logo-email.png', $email->getHtmlBody());
            $this->assertStringContainsString('?reponse=confirmee', $email->getHtmlBody());
            $this->assertStringContainsString("L'anniversaire d'Ali", $email->getTextBody());
            $this->assertStringContainsString($invitation->lienPersonnel(), $email->getTextBody());
        }
    }
}
