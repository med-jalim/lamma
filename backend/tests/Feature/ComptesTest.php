<?php

namespace Tests\Feature;

use App\Models\Utilisateur;
use App\Notifications\ReinitialisationMotDePasse;
use App\Notifications\VerificationEmail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

/*
  Tests automatiques du module Comptes (AUT-01 à AUT-04).
  RefreshDatabase : chaque test démarre avec une base vide.
  Notification::fake() : aucun e-mail n'est vraiment envoyé, on vérifie seulement qu'il est prévu.
*/
class ComptesTest extends TestCase
{
    use RefreshDatabase;

    // Crée un utilisateur de test, vérifié ou non
    private function creerUtilisateur(bool $verifie = true): Utilisateur
    {
        $utilisateur = Utilisateur::create([
            'nom' => 'Alaoui',
            'prenom' => 'Sara',
            'email' => 'sara@test.ma',
            'password' => 'MotDePasse1',
        ]);

        if ($verifie) {
            $utilisateur->markEmailAsVerified();
        }

        return $utilisateur;
    }

    // Crée le lien de vérification tel qu'il apparaît dans l'e-mail
    private function lienDeVerification(Utilisateur $utilisateur, $expiration): string
    {
        return URL::temporarySignedRoute('verification.verify', $expiration, [
            'id' => $utilisateur->id,
            'hash' => sha1($utilisateur->email),
        ]);
    }

    // ----- AUT-01 : inscription -----

    public function test_inscription_cree_un_compte_non_verifie_et_envoie_le_lien(): void
    {
        Notification::fake();

        $reponse = $this->postJson('/api/inscription', [
            'nom' => 'Alaoui',
            'prenom' => 'Sara',
            'email' => 'sara@test.ma',
            'password' => 'MotDePasse1',
            'password_confirmation' => 'MotDePasse1',
        ]);

        $reponse->assertCreated();
        $utilisateur = Utilisateur::where('email', 'sara@test.ma')->first();
        $this->assertFalse($utilisateur->hasVerifiedEmail());
        $this->assertNotEquals('MotDePasse1', $utilisateur->password); // mot de passe haché
        Notification::assertSentTo($utilisateur, VerificationEmail::class);
    }

    public function test_inscription_refuse_un_mot_de_passe_sans_majuscule_ni_chiffre(): void
    {
        $reponse = $this->postJson('/api/inscription', [
            'nom' => 'Alaoui',
            'prenom' => 'Sara',
            'email' => 'sara@test.ma',
            'password' => 'motdepasse',
            'password_confirmation' => 'motdepasse',
        ]);

        $reponse->assertStatus(422)->assertJsonValidationErrors('password');
    }

    public function test_inscription_refuse_un_email_deja_utilise(): void
    {
        $this->creerUtilisateur();

        $reponse = $this->postJson('/api/inscription', [
            'nom' => 'Autre',
            'prenom' => 'Personne',
            'email' => 'sara@test.ma',
            'password' => 'MotDePasse1',
            'password_confirmation' => 'MotDePasse1',
        ]);

        $reponse->assertStatus(422)->assertJsonValidationErrors('email');
    }

    // ----- AUT-02 : vérification de l'adresse -----

    public function test_un_lien_valide_verifie_l_adresse(): void
    {
        $utilisateur = $this->creerUtilisateur(verifie: false);

        $reponse = $this->get($this->lienDeVerification($utilisateur, now()->addHours(24)));

        $reponse->assertRedirectContains('verification=reussie');
        $this->assertTrue($utilisateur->fresh()->hasVerifiedEmail());
    }

    public function test_un_lien_expire_envoie_un_nouveau_lien(): void
    {
        Notification::fake();
        $utilisateur = $this->creerUtilisateur(verifie: false);

        $reponse = $this->get($this->lienDeVerification($utilisateur, now()->subMinute()));

        $reponse->assertRedirectContains('verification=expiree');
        $this->assertFalse($utilisateur->fresh()->hasVerifiedEmail());
        Notification::assertSentTo($utilisateur, VerificationEmail::class);
    }

    public function test_un_lien_modifie_est_refuse(): void
    {
        $utilisateur = $this->creerUtilisateur(verifie: false);
        $lien = $this->lienDeVerification($utilisateur, now()->addHours(24)).'x'; // signature cassée

        $reponse = $this->get($lien);

        $reponse->assertRedirectContains('verification=invalide');
        $this->assertFalse($utilisateur->fresh()->hasVerifiedEmail());
    }

    // ----- AUT-03 : connexion et déconnexion -----

    public function test_connexion_refusee_si_l_adresse_n_est_pas_verifiee(): void
    {
        $this->creerUtilisateur(verifie: false);

        $reponse = $this->postJson('/api/connexion', ['email' => 'sara@test.ma', 'password' => 'MotDePasse1']);

        $reponse->assertForbidden()->assertJson(['email_non_verifie' => true]);
    }

    public function test_connexion_refusee_avec_un_mauvais_mot_de_passe(): void
    {
        $this->creerUtilisateur();

        $reponse = $this->postJson('/api/connexion', ['email' => 'sara@test.ma', 'password' => 'Faux12345']);

        $reponse->assertStatus(422)->assertJsonValidationErrors('email');
    }

    public function test_connexion_refusee_si_le_compte_est_suspendu(): void
    {
        $utilisateur = $this->creerUtilisateur();
        $utilisateur->statut_compte = 'suspendu';
        $utilisateur->save();

        $reponse = $this->postJson('/api/connexion', ['email' => 'sara@test.ma', 'password' => 'MotDePasse1']);

        $reponse->assertForbidden();
    }

    public function test_connexion_puis_deconnexion(): void
    {
        $this->creerUtilisateur();

        // 1. Connexion : on reçoit un jeton
        $jeton = $this->postJson('/api/connexion', ['email' => 'sara@test.ma', 'password' => 'MotDePasse1'])
            ->assertOk()
            ->assertJsonMissingPath('utilisateur.password') // le mot de passe n'est jamais renvoyé
            ->json('token');

        // 2. Le jeton donne accès aux routes protégées
        $this->withToken($jeton)->getJson('/api/moi')->assertOk()->assertJson(['email' => 'sara@test.ma']);

        // 3. Déconnexion : le jeton est supprimé
        $this->withToken($jeton)->postJson('/api/deconnexion')->assertOk();
        $this->app['auth']->forgetGuards(); // oublie l'utilisateur gardé en mémoire pendant le test
        $this->withToken($jeton)->getJson('/api/moi')->assertUnauthorized();
    }

    public function test_route_protegee_sans_jeton(): void
    {
        $this->getJson('/api/moi')->assertUnauthorized();
    }

    // ----- AUT-04 : mot de passe oublié -----

    public function test_mot_de_passe_oublie_envoie_un_lien(): void
    {
        Notification::fake();
        $utilisateur = $this->creerUtilisateur();

        $this->postJson('/api/mot-de-passe/oublie', ['email' => 'sara@test.ma'])->assertOk();

        Notification::assertSentTo($utilisateur, ReinitialisationMotDePasse::class);
    }

    public function test_mot_de_passe_oublie_ne_revele_pas_si_l_adresse_existe(): void
    {
        $this->postJson('/api/mot-de-passe/oublie', ['email' => 'inconnu@test.ma'])->assertOk();
    }

    public function test_reinitialisation_change_le_mot_de_passe_et_deconnecte_partout(): void
    {
        $utilisateur = $this->creerUtilisateur();
        $utilisateur->createToken('ancien-appareil');
        $jeton = Password::createToken($utilisateur); // le jeton qui serait dans l'e-mail

        $this->postJson('/api/mot-de-passe/reinitialiser', [
            'token' => $jeton,
            'email' => 'sara@test.ma',
            'password' => 'NouveauMdp2',
            'password_confirmation' => 'NouveauMdp2',
        ])->assertOk();

        $this->assertEquals(0, $utilisateur->tokens()->count());
        $this->postJson('/api/connexion', ['email' => 'sara@test.ma', 'password' => 'NouveauMdp2'])->assertOk();
    }

    public function test_reinitialisation_refusee_avec_un_faux_jeton(): void
    {
        $this->creerUtilisateur();

        $this->postJson('/api/mot-de-passe/reinitialiser', [
            'token' => 'faux-jeton',
            'email' => 'sara@test.ma',
            'password' => 'NouveauMdp2',
            'password_confirmation' => 'NouveauMdp2',
        ])->assertStatus(422);
    }
}
