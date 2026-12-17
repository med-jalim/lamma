<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Evenement;
use App\Models\Utilisateur;
use App\Support\Fichiers;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

/*
  Tests automatiques de la duplication / répétition (EVT-10) et de la couverture (EVT-01).
*/
class DuplicationEtCouvertureTest extends TestCase
{
    use RefreshDatabase;

    private function creerUtilisateur(string $email = 'sara@test.ma'): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Alaoui', 'prenom' => 'Sara', 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    // Un événement publié le 31 janvier 2027, avec une tâche prise et une invitation
    private function creerEvenement(Utilisateur $organisateur): Evenement
    {
        $categorie = Categorie::firstOrCreate(['libelle' => 'Anniversaire'], ['icone' => 'cake']);
        $evenement = new Evenement([
            'categorie_id' => $categorie->id, 'titre' => 'Couscous du vendredi',
            'date_debut' => '2027-01-31 13:00', 'date_fin' => '2027-01-31 16:00', 'lieu_nom' => 'Chez Mima',
        ]);
        $evenement->organisateur_id = $organisateur->id;
        $evenement->statut = 'publie';
        $evenement->jeton_public = Str::random(40);
        $evenement->save();

        $evenement->taches()->create(['titre' => 'Acheter le pain', 'echeance' => '2027-01-30 18:00', 'statut' => 'terminee', 'responsable_id' => $organisateur->id]);
        $evenement->invitations()->forceCreate(['email' => 'nadia@test.ma', 'jeton' => Str::random(40)]);

        return $evenement;
    }

    // ----- EVT-10 : dupliquer -----

    public function test_dupliquer_cree_un_brouillon_avec_les_taches_mais_sans_les_invites(): void
    {
        $sara = $this->creerUtilisateur();
        $evenement = $this->creerEvenement($sara);

        $reponse = $this->actingAs($sara)->postJson('/evenements/'.$evenement->id.'/dupliquer', ['frequence' => 'aucune'])
            ->assertCreated();

        $copie = Evenement::find($reponse->json('ids.0'));
        $this->assertSame('Couscous du vendredi (copie)', $copie->titre);
        $this->assertSame('brouillon', $copie->statut);
        $this->assertNull($copie->jeton_public);
        $this->assertSame(0, $copie->invitations()->count());
        $tache = $copie->taches()->first();
        $this->assertSame('a_faire', $tache->statut);      // remise à faire
        $this->assertNull($tache->responsable_id);         // sans responsable
    }

    public function test_repeter_chaque_mois_decale_les_dates_sans_deborder(): void
    {
        $sara = $this->creerUtilisateur();
        $evenement = $this->creerEvenement($sara);

        $reponse = $this->actingAs($sara)->postJson('/evenements/'.$evenement->id.'/dupliquer', ['frequence' => 'mois', 'nombre' => 2])
            ->assertCreated();

        $copies = Evenement::find($reponse->json('ids'))->sortBy('date_debut')->values();
        // 31 janvier + 1 mois = 28 février (pas le 3 mars) ; + 2 mois = 31 mars
        $this->assertSame('2027-02-28 13:00', $copies[0]->date_debut->format('Y-m-d H:i'));
        $this->assertSame('2027-03-31 13:00', $copies[1]->date_debut->format('Y-m-d H:i'));
        $this->assertSame('Couscous du vendredi', $copies[0]->titre); // pas de « (copie) » pour une répétition
        // La tâche du 30 janvier passe au 28 février (février n'a pas de 30)
        $this->assertSame('2027-02-28 18:00', $copies[0]->taches()->first()->echeance->format('Y-m-d H:i'));
        $this->assertSame('mois', $evenement->fresh()->recurrence);
    }

    public function test_repeter_demande_un_nombre_raisonnable(): void
    {
        $sara = $this->creerUtilisateur();
        $evenement = $this->creerEvenement($sara);

        $this->actingAs($sara)->postJson('/evenements/'.$evenement->id.'/dupliquer', ['frequence' => 'semaine', 'nombre' => 50])
            ->assertStatus(422)->assertJsonValidationErrors('nombre');
    }

    public function test_un_inconnu_ne_peut_pas_dupliquer(): void
    {
        $sara = $this->creerUtilisateur();
        $karim = $this->creerUtilisateur('karim@test.ma');
        $evenement = $this->creerEvenement($sara);

        $this->actingAs($karim)->postJson('/evenements/'.$evenement->id.'/dupliquer', ['frequence' => 'aucune'])
            ->assertForbidden();
    }

    // ----- EVT-01 : couverture -----

    public function test_choisir_une_photo_de_la_galerie(): void
    {
        $sara = $this->creerUtilisateur();
        $evenement = $this->creerEvenement($sara);
        $adresse = Fichiers::adresseGalerie().'photo-123-1200.webp';

        $this->actingAs($sara)->postJson('/evenements/'.$evenement->id.'/couverture', ['galerie' => $adresse])
            ->assertOk()->assertJsonPath('data.couverture', $adresse);
    }

    public function test_retirer_une_photo_de_la_galerie_ne_l_efface_pas_de_r2(): void
    {
        // La photo de la galerie est partagée par tous les événements : elle doit rester dans R2
        Storage::disk('r2')->put('site/photos/photo-123-1200.webp', 'image partagée');
        $sara = $this->creerUtilisateur();
        $evenement = $this->creerEvenement($sara);
        $this->actingAs($sara)->postJson('/evenements/'.$evenement->id.'/couverture', ['galerie' => Fichiers::adresseGalerie().'photo-123-1200.webp']);

        $this->actingAs($sara)->deleteJson('/evenements/'.$evenement->id.'/couverture')->assertOk();

        Storage::disk('r2')->assertExists('site/photos/photo-123-1200.webp');
    }

    public function test_la_commande_fait_pointer_l_ancienne_galerie_unsplash_vers_r2(): void
    {
        $sara = $this->creerUtilisateur();
        $evenement = $this->creerEvenement($sara);
        $evenement->update(['couverture' => 'https://images.unsplash.com/photo-123?auto=format&q=70&w=1200&h=600&fit=crop']);

        $this->artisan('fichiers:vers-r2')->assertSuccessful();

        $this->assertSame(Fichiers::adresseGalerie().'photo-123-1200.webp', $evenement->fresh()->couverture);
    }

    public function test_une_adresse_qui_n_est_pas_de_la_galerie_est_refusee(): void
    {
        $sara = $this->creerUtilisateur();
        $evenement = $this->creerEvenement($sara);

        $this->actingAs($sara)->postJson('/evenements/'.$evenement->id.'/couverture', ['galerie' => 'https://site-pirate.com/image.jpg'])
            ->assertStatus(422);
    }

    public function test_envoyer_sa_propre_image_dans_r2_puis_la_retirer(): void
    {
        $sara = $this->creerUtilisateur();
        $evenement = $this->creerEvenement($sara);

        $this->actingAs($sara)->post('/evenements/'.$evenement->id.'/couverture', ['image' => UploadedFile::fake()->create('fete.jpg', 30, 'image/jpeg')])
            ->assertOk();
        $this->assertStringContainsString('couvertures/', $evenement->fresh()->couverture);
        Storage::disk('r2')->assertCount('couvertures', 1);

        $this->actingAs($sara)->deleteJson('/evenements/'.$evenement->id.'/couverture')->assertOk();
        $this->assertNull($evenement->fresh()->couverture);
        Storage::disk('r2')->assertCount('couvertures', 0);
    }

    public function test_chaque_copie_a_son_propre_fichier_de_couverture(): void
    {
        $sara = $this->creerUtilisateur();
        $evenement = $this->creerEvenement($sara);
        $this->actingAs($sara)->post('/evenements/'.$evenement->id.'/couverture', ['image' => UploadedFile::fake()->create('fete.jpg', 30, 'image/jpeg')]);

        $reponse = $this->actingAs($sara)->postJson('/evenements/'.$evenement->id.'/dupliquer', ['frequence' => 'aucune']);
        $copie = Evenement::find($reponse->json('ids.0'));

        $this->assertNotSame($evenement->fresh()->couverture, $copie->couverture);
        Storage::disk('r2')->assertCount('couvertures', 2);

        // Retirer la couverture de la copie ne touche pas celle de l'original
        $this->actingAs($sara)->deleteJson('/evenements/'.$copie->id.'/couverture')->assertOk();
        Storage::disk('r2')->assertCount('couvertures', 1);
    }

    public function test_la_commande_range_les_anciennes_images_dans_r2(): void
    {
        $sara = $this->creerUtilisateur();
        $evenement = $this->creerEvenement($sara);
        // Une ancienne couverture gardée en texte dans la base (avant R2)
        $evenement->update(['couverture' => 'data:image/png;base64,'.base64_encode('faux contenu')]);

        $this->artisan('fichiers:vers-r2')->assertSuccessful();

        $adresse = $evenement->fresh()->couverture;
        $this->assertStringEndsWith('.png', $adresse);
        Storage::disk('r2')->assertCount('couvertures', 1);
        $this->artisan('fichiers:vers-r2')->assertSuccessful(); // relancée : rien ne change
        $this->assertSame($adresse, $evenement->fresh()->couverture);
    }

    public function test_la_liste_n_envoie_pas_la_couverture(): void
    {
        $sara = $this->creerUtilisateur();
        $evenement = $this->creerEvenement($sara);
        $evenement->update(['couverture' => Fichiers::adresseGalerie().'photo-123-1200.webp']);

        $this->actingAs($sara)->getJson('/evenements')->assertJsonMissingPath('data.0.couverture');
        $this->actingAs($sara)->getJson('/evenements/'.$evenement->id)->assertJsonPath('data.couverture', Fichiers::adresseGalerie().'photo-123-1200.webp');
    }
}
