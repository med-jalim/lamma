<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Commentaire;
use App\Models\Evenement;
use App\Models\Invitation;
use App\Models\TypeNotification;
use App\Models\Utilisateur;
use App\Notifications\InvitationRecue;
use App\Notifications\MentionCommentaire;
use App\Notifications\RappelVeille;
use App\Notifications\ResumeEvenement;
use App\Support\Prevenir;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Tests\TestCase;

/*
  Tests automatiques des notifications (NOT-01 à NOT-03) et des préférences (AUT-06).
  Sara organise ; Karim a un compte et est invité.
*/
class NotificationsTest extends TestCase
{
    use RefreshDatabase;

    private Utilisateur $sara;

    private Utilisateur $karim;

    private Evenement $evenement;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();

        $this->sara = $this->creerUtilisateur('sara@test.ma');
        $this->karim = $this->creerUtilisateur('karim@test.ma');

        $categorie = Categorie::firstOrCreate(['libelle' => 'Repas'], ['icone' => 'utensils']);
        $this->evenement = new Evenement(['categorie_id' => $categorie->id, 'titre' => 'Couscous', 'date_debut' => now()->addWeek(), 'lieu_nom' => 'Chez Sara']);
        $this->evenement->organisateur_id = $this->sara->id;
        $this->evenement->statut = 'publie';
        $this->evenement->save();
    }

    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => ucfirst(strtok($email, '@')), 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    private function inviter(string $email, string $statut = 'sans_reponse'): Invitation
    {
        return $this->evenement->invitations()->forceCreate(['email' => $email, 'jeton' => Str::random(40), 'statut' => $statut]);
    }

    private function mention(): MentionCommentaire
    {
        $commentaire = new Commentaire(['contenu' => '@Karim tu viens ?']);
        $commentaire->evenement_id = $this->evenement->id;
        $commentaire->auteur_id = $this->sara->id;
        $commentaire->save();

        return new MentionCommentaire($commentaire, $this->sara);
    }

    private function choisir(Utilisateur $utilisateur, string $code, bool $parEmail, bool $dansApp): void
    {
        $type = TypeNotification::where('code', $code)->first();
        $utilisateur->preferencesNotification()->syncWithoutDetaching([$type->id => ['par_email' => $parEmail, 'dans_app' => $dansApp]]);
    }

    // ----- Prevenir : le choix des canaux -----

    public function test_par_defaut_l_application_et_l_email(): void
    {
        Prevenir::personne($this->karim, 'mention', 'Sara vous a cité.', $this->evenement, $this->mention());

        $this->assertSame(1, $this->karim->notificationsRecues()->count());
        Notification::assertSentTo($this->karim, MentionCommentaire::class);
    }

    public function test_les_preferences_coupent_un_canal(): void
    {
        $this->choisir($this->karim, 'mention', parEmail: false, dansApp: true);
        Prevenir::personne($this->karim, 'mention', 'Sara vous a cité.', $this->evenement, $this->mention());
        $this->assertSame(1, $this->karim->notificationsRecues()->count());
        Notification::assertNothingSentTo($this->karim);

        $this->choisir($this->karim, 'mention', parEmail: true, dansApp: false);
        Prevenir::personne($this->karim, 'mention', 'Encore.', $this->evenement, $this->mention());
        $this->assertSame(1, $this->karim->notificationsRecues()->count()); // pas de nouvelle ligne
        Notification::assertSentTo($this->karim, MentionCommentaire::class);
    }

    public function test_un_email_essentiel_part_toujours(): void
    {
        $this->choisir($this->karim, 'invitation', parEmail: false, dansApp: true); // forcé en base
        $invitation = $this->inviter('karim@test.ma');

        Prevenir::personne('karim@test.ma', 'invitation', 'Sara vous invite.', $this->evenement, new InvitationRecue($this->evenement, $invitation));

        Notification::assertSentTo($this->karim, InvitationRecue::class);
    }

    public function test_sans_compte_seulement_l_email(): void
    {
        $invitation = $this->inviter('amina@test.ma');

        Prevenir::personne('amina@test.ma', 'invitation', 'Sara vous invite.', $this->evenement, new InvitationRecue($this->evenement, $invitation));

        Notification::assertSentOnDemand(InvitationRecue::class, fn ($notification, $canaux, $destinataire) => $destinataire->routes['mail'] === 'amina@test.ma');
        $this->assertDatabaseCount('notifications', 0);
    }

    // ----- NOT-01 : le centre de notifications -----

    public function test_le_centre_lues_et_non_lues(): void
    {
        Prevenir::personne($this->karim, 'reponse', 'Première.', $this->evenement);
        Prevenir::personne($this->karim, 'reponse', 'Deuxième.', $this->evenement);
        Prevenir::personne($this->sara, 'reponse', 'Pour Sara.', $this->evenement);

        $this->actingAs($this->karim)->getJson('/notifications')
            ->assertOk()
            ->assertJsonPath('non_lues', 2)
            ->assertJsonCount(2, 'notifications')
            ->assertJsonPath('notifications.0.contenu', 'Deuxième.')
            ->assertJsonPath('notifications.0.type', 'reponse');

        $premiere = $this->karim->notificationsRecues()->where('contenu', 'Première.')->first();
        $pourSara = $this->sara->notificationsRecues()->first();

        $this->actingAs($this->karim)->postJson('/notifications/'.$pourSara->id.'/lue')->assertNotFound();
        $this->actingAs($this->karim)->postJson('/notifications/'.$premiere->id.'/lue')->assertOk();
        $this->actingAs($this->karim)->getJson('/notifications/non-lues')->assertJsonPath('non_lues', 1);

        $this->actingAs($this->karim)->postJson('/notifications/tout-lire')->assertOk();
        $this->actingAs($this->karim)->getJson('/notifications/non-lues')->assertJsonPath('non_lues', 0);
        $this->assertFalse($pourSara->fresh()->lue); // celles de Sara ne bougent pas
    }

    public function test_l_organisateur_voit_les_reponses(): void
    {
        $invitation = $this->inviter('karim@test.ma');

        $this->putJson('/invitations/'.$invitation->jeton, ['reponse' => 'confirmee', 'nb_accompagnants' => 0])->assertOk();

        $this->assertSame('Karim vient à « Couscous ».', $this->sara->notificationsRecues()->first()->contenu);
    }

    // ----- AUT-06 : les préférences -----

    public function test_preferences_par_type_et_par_canal(): void
    {
        $this->actingAs($this->karim)->getJson('/preferences-notifications')
            ->assertOk()
            ->assertJsonFragment(['code' => 'mention', 'par_email' => true, 'dans_app' => true, 'essentiel' => false]);

        $this->actingAs($this->karim)->putJson('/preferences-notifications/mention', ['par_email' => false, 'dans_app' => true])->assertOk();
        // Un e-mail essentiel reste activé, même si on demande de le couper
        $this->actingAs($this->karim)->putJson('/preferences-notifications/annulation', ['par_email' => false, 'dans_app' => false])->assertOk();

        $this->actingAs($this->karim)->getJson('/preferences-notifications')
            ->assertJsonFragment(['code' => 'mention', 'par_email' => false, 'dans_app' => true])
            ->assertJsonFragment(['code' => 'annulation', 'par_email' => true, 'dans_app' => false]);
    }

    // ----- NOT-03 : la désinscription en un clic -----

    public function test_desinscription_en_un_clic(): void
    {
        $lien = URL::signedRoute('desinscription', ['utilisateur' => $this->karim->id, 'code' => 'mention']);

        $this->get($lien)->assertOk()->assertSee('Vous ne recevrez plus');
        $this->actingAs($this->karim)->getJson('/preferences-notifications')
            ->assertJsonFragment(['code' => 'mention', 'par_email' => false, 'dans_app' => true]);

        // Un lien modifié à la main ne marche pas ; un type essentiel ne se désinscrit pas
        $this->get('/desinscription/'.$this->karim->id.'/mention')->assertForbidden();
        $this->get(URL::signedRoute('desinscription', ['utilisateur' => $this->karim->id, 'code' => 'annulation']))->assertNotFound();
    }

    public function test_l_email_non_essentiel_porte_le_lien(): void
    {
        Prevenir::personne($this->karim, 'mention', 'Sara vous a cité.', $this->evenement, $this->mention());

        Notification::assertSentTo($this->karim, MentionCommentaire::class, function ($notification) {
            $html = (string) $notification->toMail($this->karim)->render();

            return str_contains($notification->lienDesinscription, '/desinscription/')
                && str_contains($html, 'Ne plus recevoir ce type');
        });
    }

    // ----- NOT-02 : rappel la veille et résumé après l'événement -----

    public function test_rappel_la_veille(): void
    {
        $this->evenement->date_debut = now()->addDay()->setTime(20, 0);
        $this->evenement->save();
        $this->inviter('karim@test.ma', 'confirmee');
        $this->inviter('amina@test.ma', 'sans_reponse'); // n'a pas confirmé : pas de rappel

        $this->artisan('evenements:rappels-veille')->assertSuccessful();

        Notification::assertSentTo([$this->sara, $this->karim], RappelVeille::class);
        Notification::assertSentOnDemandTimes(RappelVeille::class, 0);
        $this->assertSame('C\'est demain : « Couscous » à 20:00.', $this->karim->notificationsRecues()->first()->contenu);
    }

    public function test_resume_quand_l_evenement_se_termine(): void
    {
        $this->evenement->date_debut = now()->subHours(5);
        $this->evenement->date_fin = now()->subHour();
        $this->evenement->save();
        $this->inviter('karim@test.ma', 'confirmee');

        $this->artisan('evenements:statuts')->assertSuccessful();

        $this->assertSame('termine', $this->evenement->fresh()->statut);
        Notification::assertSentTo($this->karim, ResumeEvenement::class, function ($notification) {
            return str_contains((string) $notification->toMail($this->karim)->render(), 'onglet=album');
        });
    }
}
