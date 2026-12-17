<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Evenement;
use App\Models\Invitation;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

/*
  Tests automatiques du profil (AUT-05, AUT-07, AUT-08) et du fichier .ics (EVT-11).
*/
class ProfilEtAgendaTest extends TestCase
{
    use RefreshDatabase;

    private function creerUtilisateur(string $email = 'sara@test.ma'): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Alaoui', 'prenom' => 'Sara', 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    // Un événement publié, sur lien, le 10 janvier 2027 à 19:00
    private function creerEvenement(Utilisateur $organisateur, array $changements = []): Evenement
    {
        $categorie = Categorie::firstOrCreate(['libelle' => 'Anniversaire'], ['icone' => 'cake']);
        $evenement = new Evenement(array_merge([
            'categorie_id' => $categorie->id,
            'titre' => 'Anniversaire de Sara',
            'date_debut' => '2027-01-10 19:00',
            'lieu_nom' => 'Chez Sara',
            'visibilite' => 'lien',
        ], $changements));
        $evenement->organisateur_id = $organisateur->id;
        $evenement->statut = 'publie';
        $evenement->jeton_public = Str::random(40);
        $evenement->save();

        return $evenement;
    }

    // ----- AUT-05 : profil -----

    public function test_on_peut_modifier_son_profil(): void
    {
        $sara = $this->creerUtilisateur();

        $this->actingAs($sara)->putJson('/profil', [
            'nom' => 'Alaoui', 'prenom' => 'Sarah', 'bio' => 'J\'adore le thé.',
            'telephone' => '+212 6 12 34 56 78', 'fuseau' => 'Europe/Paris', 'langue' => 'fr',
        ])->assertOk()->assertJsonPath('prenom', 'Sarah');

        $this->assertSame('Europe/Paris', $sara->fresh()->fuseau);
    }

    public function test_un_faux_fuseau_ou_telephone_est_refuse(): void
    {
        $sara = $this->creerUtilisateur();

        $this->actingAs($sara)->putJson('/profil', [
            'nom' => 'Alaoui', 'prenom' => 'Sara', 'telephone' => 'abc', 'fuseau' => 'Mars/Olympus', 'langue' => 'fr',
        ])->assertStatus(422)->assertJsonValidationErrors(['telephone', 'fuseau']);
    }

    public function test_la_photo_est_rangee_dans_r2_et_l_ancienne_est_effacee(): void
    {
        $sara = $this->creerUtilisateur();

        $this->actingAs($sara)->post('/profil/photo', ['photo' => UploadedFile::fake()->create('moi.jpg', 30, 'image/jpeg')])->assertOk();
        $premiere = $sara->fresh()->photo;
        $this->assertStringContainsString('photos/', $premiere); // la base garde une adresse, pas l'image
        Storage::disk('r2')->assertCount('photos', 1);

        // Une nouvelle photo remplace l'ancienne : un seul fichier reste dans R2
        $this->actingAs($sara)->post('/profil/photo', ['photo' => UploadedFile::fake()->create('moi2.jpg', 30, 'image/jpeg')])->assertOk();
        $this->assertNotSame($premiere, $sara->fresh()->photo);
        Storage::disk('r2')->assertCount('photos', 1);

        // Retirer la photo l'efface aussi de R2
        $this->actingAs($sara)->deleteJson('/profil/photo')->assertOk();
        $this->assertNull($sara->fresh()->photo);
        Storage::disk('r2')->assertCount('photos', 0);
    }

    public function test_un_fichier_qui_n_est_pas_une_image_est_refuse(): void
    {
        $sara = $this->creerUtilisateur();

        $this->actingAs($sara)->postJson('/profil/photo', ['photo' => UploadedFile::fake()->create('virus.pdf', 10, 'application/pdf')])
            ->assertStatus(422);
    }

    // ----- AUT-07 : export -----

    public function test_l_export_contient_ses_donnees_sans_le_mot_de_passe(): void
    {
        $sara = $this->creerUtilisateur();
        $this->creerEvenement($sara);

        $reponse = $this->actingAs($sara)->get('/profil/export')->assertOk();

        $reponse->assertHeader('Content-Disposition', 'attachment; filename="mes-donnees-lamma.json"');
        $reponse->assertJsonPath('profil.email', 'sara@test.ma');
        $reponse->assertJsonPath('evenements_organises.0.titre', 'Anniversaire de Sara');
        $this->assertStringNotContainsString('password', $reponse->getContent());
    }

    // ----- AUT-08 : suppression du compte -----

    public function test_la_suppression_demande_le_bon_mot_de_passe(): void
    {
        $sara = $this->creerUtilisateur();

        $this->actingAs($sara)->deleteJson('/profil', ['password' => 'Faux12345'])
            ->assertStatus(422)->assertJsonValidationErrors('password');
        $this->assertSame('actif', $sara->fresh()->statut_compte);
    }

    public function test_la_suppression_anonymise_le_compte_et_garde_les_evenements(): void
    {
        $sara = $this->creerUtilisateur();
        $publie = $this->creerEvenement($sara);
        $brouillon = $this->creerEvenement($sara, ['titre' => 'Brouillon']);
        $brouillon->statut = 'brouillon';
        $brouillon->save();
        $sara->createToken('lamma');

        $this->actingAs($sara)->deleteJson('/profil', ['password' => 'MotDePasse1'])->assertOk();

        $sara->refresh();
        $this->assertSame('supprime', $sara->statut_compte);
        $this->assertStringEndsWith('@lamma.invalid', $sara->email);
        $this->assertFalse(Hash::check('MotDePasse1', $sara->password)); // l'ancien mot de passe ne marche plus
        $this->assertSame(0, $sara->tokens()->count());
        $this->assertModelExists($publie);       // l'événement publié reste pour les invités
        $this->assertSoftDeleted($brouillon);    // le brouillon est supprimé (suppression logique, comme ailleurs)
    }

    // ----- EVT-11 : fichier .ics -----

    public function test_le_fichier_ics_est_correct(): void
    {
        $sara = $this->creerUtilisateur();
        // Fuseau de Paris : UTC+1 en janvier (un décalage stable, facile à vérifier)
        $evenement = $this->creerEvenement($sara, ['description' => 'Apportez, si possible; un gâteau', 'fuseau' => 'Europe/Paris']);

        $reponse = $this->actingAs($sara)->get('/evenements/'.$evenement->id.'/ics')->assertOk();
        $contenu = $reponse->getContent();

        $this->assertStringContainsString('text/calendar', $reponse->headers->get('Content-Type'));
        $this->assertStringContainsString("BEGIN:VEVENT\r\n", $contenu);
        // 19:00 à Paris (UTC+1) = 18:00 en heure universelle ; 3 heures par défaut sans heure de fin
        $this->assertStringContainsString('DTSTART:20270110T180000Z', $contenu);
        $this->assertStringContainsString('DTEND:20270110T210000Z', $contenu);
        // Les virgules et points-virgules sont échappés
        $this->assertStringContainsString('Apportez\, si possible\; un gâteau', $contenu);
        $this->assertStringContainsString('LOCATION:Chez Sara', $contenu);
    }

    public function test_un_inconnu_ne_peut_pas_telecharger_l_ics_d_un_evenement(): void
    {
        $sara = $this->creerUtilisateur();
        $karim = $this->creerUtilisateur('karim@test.ma');
        $evenement = $this->creerEvenement($sara);

        $this->actingAs($karim)->getJson('/evenements/'.$evenement->id.'/ics')->assertForbidden();
    }

    public function test_un_invite_et_le_lien_public_donnent_l_ics_sans_compte(): void
    {
        $sara = $this->creerUtilisateur();
        $evenement = $this->creerEvenement($sara);
        $invitation = new Invitation;
        $invitation->evenement_id = $evenement->id;
        $invitation->email = 'nadia@test.ma';
        $invitation->jeton = Str::random(40);
        $invitation->save();

        $this->get('/invitations/'.$invitation->jeton.'/ics')->assertOk();
        $this->get('/public/evenements/'.$evenement->jeton_public.'/ics')->assertOk();
        $this->get('/invitations/faux-jeton/ics')->assertNotFound();
    }
}
