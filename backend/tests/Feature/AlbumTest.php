<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Evenement;
use App\Models\Media;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

/*
  Tests automatiques de l'album (MED-01 à MED-06).
  Sara organise ; Karim a confirmé ; Nadia est invitée mais n'a pas encore répondu.
  R2 est un faux disque (voir TestCase) : on y dépose nous-mêmes les fichiers « envoyés par le navigateur ».
*/
class AlbumTest extends TestCase
{
    use RefreshDatabase;

    private Utilisateur $sara;

    private Utilisateur $karim;

    private Utilisateur $nadia;

    private Evenement $evenement;

    protected function setUp(): void
    {
        parent::setUp();

        $this->sara = $this->creerUtilisateur('sara@test.ma');
        $this->karim = $this->creerUtilisateur('karim@test.ma');
        $this->nadia = $this->creerUtilisateur('nadia@test.ma');

        $categorie = Categorie::firstOrCreate(['libelle' => 'Repas'], ['icone' => 'utensils']);
        $this->evenement = new Evenement(['categorie_id' => $categorie->id, 'titre' => 'Couscous du vendredi', 'date_debut' => now()->addWeek(), 'lieu_nom' => 'Chez Sara']);
        $this->evenement->organisateur_id = $this->sara->id;
        $this->evenement->statut = 'publie';
        $this->evenement->save();

        $this->evenement->invitations()->forceCreate(['email' => 'karim@test.ma', 'jeton' => Str::random(40), 'statut' => 'confirmee']);
        $this->evenement->invitations()->forceCreate(['email' => 'nadia@test.ma', 'jeton' => Str::random(40), 'statut' => 'sans_reponse']);
    }

    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => ucfirst(strtok($email, '@')), 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    private function url(string $suite = ''): string
    {
        return '/evenements/'.$this->evenement->id.'/medias'.$suite;
    }

    // Les trois temps d'un envoi : préparer, déposer dans R2 (ce que fait le navigateur), confirmer
    private function ajouterPhoto(Utilisateur $auteur): Media
    {
        $envoi = $this->actingAs($auteur)->postJson($this->url('/preparer'), [
            'fichiers' => [['nom' => 'plage.jpg', 'type' => 'image/jpeg', 'taille' => 2000, 'taille_miniature' => 300]],
        ])->assertOk()->json('envois.0');

        Storage::disk('r2')->put($envoi['fichier'], str_repeat('a', 2000));
        Storage::disk('r2')->put($envoi['miniature'], str_repeat('b', 300));

        $this->actingAs($auteur)->postJson($this->url(), [
            'medias' => [['fichier' => $envoi['fichier'], 'miniature' => $envoi['miniature']]],
        ])->assertCreated();

        return Media::latest('id')->first();
    }

    // ----- MED-01 à MED-03 : ajouter -----

    public function test_un_participant_ajoute_une_photo_avec_sa_miniature(): void
    {
        $media = $this->ajouterPhoto($this->karim);

        $this->assertSame('photo', $media->type);
        $this->assertSame('jpg', $media->format);
        $this->assertSame(2000, $media->taille); // la taille vient de R2, pas de ce qu'a annoncé le navigateur
        $this->assertStringContainsString('/medias/'.$this->evenement->id.'/', $media->fichier);
        $this->assertStringEndsWith('-mini.jpg', $media->miniature);
    }

    public function test_les_formats_et_les_tailles_sont_controles(): void
    {
        $preparer = fn (array $fichier) => $this->actingAs($this->karim)->postJson($this->url('/preparer'), ['fichiers' => [$fichier]]);

        $preparer(['nom' => 'doc.pdf', 'type' => 'application/pdf', 'taille' => 100])->assertUnprocessable();
        $preparer(['nom' => 'grosse.jpg', 'type' => 'image/jpeg', 'taille' => 11 * 1024 * 1024])->assertUnprocessable();
        $preparer(['nom' => 'film.mov', 'type' => 'video/quicktime', 'taille' => 150 * 1024 * 1024])->assertOk()
            ->assertJsonPath('envois.0.miniature', null); // pas de miniature pour une vidéo
        $preparer(['nom' => 'long.mp4', 'type' => 'video/mp4', 'taille' => 201 * 1024 * 1024])->assertUnprocessable();
    }

    public function test_un_fichier_qui_n_est_pas_arrive_dans_r2_est_refuse(): void
    {
        $envoi = $this->actingAs($this->karim)->postJson($this->url('/preparer'), [
            'fichiers' => [['nom' => 'a.jpg', 'type' => 'image/jpeg', 'taille' => 10]],
        ])->json('envois.0');

        // Le navigateur n'a rien déposé dans R2
        $this->actingAs($this->karim)->postJson($this->url(), ['medias' => [['fichier' => $envoi['fichier']]]])->assertUnprocessable();

        // Un chemin qui n'appartient pas à cet événement est refusé aussi
        Storage::disk('r2')->put('photos/autre.jpg', 'x');
        $this->actingAs($this->karim)->postJson($this->url(), ['medias' => [['fichier' => 'photos/autre.jpg']]])->assertUnprocessable();
        $this->assertSame(0, Media::count());
    }

    public function test_seuls_les_participants_confirmes_ajoutent_mais_tous_les_invites_regardent(): void
    {
        $this->ajouterPhoto($this->sara);

        // Nadia n'a pas confirmé : elle voit l'album mais ne peut pas ajouter
        $this->actingAs($this->nadia)->getJson($this->url())->assertOk()
            ->assertJsonCount(1, 'medias')
            ->assertJsonPath('peut_ajouter', false);
        $this->actingAs($this->nadia)->postJson($this->url('/preparer'), [
            'fichiers' => [['nom' => 'a.jpg', 'type' => 'image/jpeg', 'taille' => 10]],
        ])->assertForbidden();

        // Un inconnu ne voit rien
        $inconnu = $this->creerUtilisateur('inconnu@test.ma');
        $this->actingAs($inconnu)->getJson($this->url())->assertForbidden();
    }

    // ----- MED-04 et MED-05 : regarder, télécharger, aimer -----

    public function test_aimer_puis_ne_plus_aimer(): void
    {
        $media = $this->ajouterPhoto($this->karim);

        $this->actingAs($this->nadia)->postJson('/medias/'.$media->id.'/aimer')->assertJson(['j_aime' => true, 'nb_likes' => 1]);
        $this->actingAs($this->nadia)->postJson('/medias/'.$media->id.'/aimer')->assertJson(['j_aime' => false, 'nb_likes' => 0]);
    }

    public function test_telecharger_un_fichier_et_les_photos_en_zip(): void
    {
        $media = $this->ajouterPhoto($this->karim);
        $this->ajouterPhoto($this->sara);

        $this->actingAs($this->nadia)->getJson('/medias/'.$media->id.'/telecharger')->assertOk()
            ->assertJsonPath('adresse', fn ($adresse) => str_starts_with($adresse, 'https://r2.test/telecharger/medias/'));

        $zip = $this->actingAs($this->nadia)->get($this->url('/zip'))->assertOk();
        $this->assertSame('application/zip', $zip->headers->get('Content-Type'));
        $this->assertStringStartsWith("PK\x03\x04", $zip->streamedContent()); // la signature d'un fichier ZIP
    }

    // ----- MED-06 : signaler et supprimer -----

    public function test_signaler_un_media_une_seule_fois(): void
    {
        $media = $this->ajouterPhoto($this->karim);
        $signaler = fn (Utilisateur $qui) => $this->actingAs($qui)->postJson('/medias/'.$media->id.'/signaler', ['motif' => 'Photo gênante']);

        $signaler($this->nadia)->assertCreated();
        $signaler($this->nadia)->assertUnprocessable();  // déjà signalé
        $signaler($this->karim)->assertUnprocessable();  // son propre fichier
        $this->assertDatabaseHas('signalements', ['media_id' => $media->id, 'auteur_id' => $this->nadia->id, 'statut' => 'ouvert']);
    }

    public function test_seuls_l_auteur_et_les_organisateurs_suppriment_et_les_fichiers_quittent_r2(): void
    {
        $media = $this->ajouterPhoto($this->karim);
        Storage::disk('r2')->assertCount('medias/'.$this->evenement->id, 2); // la photo et sa miniature

        $this->actingAs($this->nadia)->deleteJson('/medias/'.$media->id)->assertForbidden();
        $this->actingAs($this->sara)->deleteJson('/medias/'.$media->id)->assertOk();

        Storage::disk('r2')->assertCount('medias/'.$this->evenement->id, 0);
        $this->assertSame(0, Media::count());
    }

    public function test_un_media_masque_n_apparait_plus(): void
    {
        $media = $this->ajouterPhoto($this->karim);
        $media->statut = 'masque';
        $media->save();

        $this->actingAs($this->sara)->getJson($this->url())->assertJsonCount(0, 'medias');
        $this->actingAs($this->sara)->postJson('/medias/'.$media->id.'/aimer')->assertNotFound();
    }
}
