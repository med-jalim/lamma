<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Commentaire;
use App\Models\Evenement;
use App\Models\Media;
use App\Models\Utilisateur;
use App\Notifications\MentionCommentaire;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Tests\TestCase;

/*
  Tests automatiques des échanges (COM-01 à COM-03).
  Sara organise ; Karim est invité ; Omar n'a rien à voir avec l'événement.
*/
class EchangesTest extends TestCase
{
    use RefreshDatabase;

    private Utilisateur $sara;

    private Utilisateur $karim;

    private Utilisateur $omar;

    private Evenement $evenement;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();

        $this->sara = $this->creerUtilisateur('sara@test.ma');
        $this->karim = $this->creerUtilisateur('karim@test.ma');
        $this->omar = $this->creerUtilisateur('omar@test.ma');

        $categorie = Categorie::firstOrCreate(['libelle' => 'Repas'], ['icone' => 'utensils']);
        $this->evenement = new Evenement(['categorie_id' => $categorie->id, 'titre' => 'Couscous du vendredi', 'date_debut' => now()->addWeek(), 'lieu_nom' => 'Chez Sara']);
        $this->evenement->organisateur_id = $this->sara->id;
        $this->evenement->statut = 'publie';
        $this->evenement->save();

        $this->evenement->invitations()->forceCreate(['email' => 'karim@test.ma', 'jeton' => Str::random(40), 'statut' => 'sans_reponse']);
    }

    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => ucfirst(strtok($email, '@')), 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    private function url(): string
    {
        return '/evenements/'.$this->evenement->id.'/commentaires';
    }

    public function test_un_invite_ecrit_et_on_lui_repond(): void
    {
        $this->actingAs($this->karim)->postJson($this->url(), ['contenu' => 'Je ramène les msemen !'])->assertCreated();
        $message = Commentaire::first();

        $this->actingAs($this->sara)->postJson($this->url(), ['contenu' => 'Parfait, merci', 'parent_id' => $message->id])
            ->assertCreated()->assertJsonPath('message', 'Réponse publiée.');

        $this->actingAs($this->karim)->getJson($this->url())
            ->assertOk()
            ->assertJsonCount(1, 'commentaires')
            ->assertJsonPath('commentaires.0.contenu', 'Je ramène les msemen !')
            ->assertJsonPath('commentaires.0.reponses.0.contenu', 'Parfait, merci');
    }

    public function test_on_ne_repond_pas_a_une_reponse(): void
    {
        $this->actingAs($this->karim)->postJson($this->url(), ['contenu' => 'Question'])->assertCreated();
        $this->actingAs($this->sara)->postJson($this->url(), ['contenu' => 'Réponse', 'parent_id' => Commentaire::first()->id])->assertCreated();
        $reponse = Commentaire::whereNotNull('parent_id')->first();

        $this->actingAs($this->karim)->postJson($this->url(), ['contenu' => 'Encore', 'parent_id' => $reponse->id])
            ->assertStatus(422)->assertJsonValidationErrors('parent_id');
    }

    public function test_une_personne_exterieure_ne_lit_ni_n_ecrit(): void
    {
        $this->actingAs($this->omar)->getJson($this->url())->assertForbidden();
        $this->actingAs($this->omar)->postJson($this->url(), ['contenu' => 'Coucou'])->assertForbidden();
        $this->actingAs($this->karim)->postJson($this->url(), ['contenu' => ''])->assertJsonValidationErrors('contenu');
    }

    public function test_seul_l_organisateur_epingle_une_annonce(): void
    {
        $this->actingAs($this->karim)->postJson($this->url(), ['contenu' => 'Premier'])->assertCreated();
        $this->actingAs($this->sara)->postJson($this->url(), ['contenu' => 'Rendez-vous à 20 h'])->assertCreated();
        $annonce = Commentaire::where('contenu', 'Rendez-vous à 20 h')->first();
        $premier = Commentaire::where('contenu', 'Premier')->first();

        $this->actingAs($this->karim)->postJson('/commentaires/'.$premier->id.'/epingler')->assertForbidden();
        $this->actingAs($this->sara)->postJson('/commentaires/'.$premier->id.'/epingler')->assertOk();

        // L'annonce épinglée passe en tête, même si elle est plus ancienne qu'un autre message
        $this->actingAs($this->karim)->getJson($this->url())
            ->assertJsonPath('commentaires.0.contenu', 'Premier')
            ->assertJsonPath('commentaires.0.epingle', true);
        $this->assertFalse($annonce->fresh()->epingle);
    }

    public function test_une_mention_previent_la_personne_par_email(): void
    {
        $this->actingAs($this->sara)->postJson($this->url(), [
            'contenu' => '@Karim tu peux prendre le pain ?',
            'mentions' => [$this->karim->id, $this->omar->id], // Omar n'est pas de l'événement : ignoré
        ])->assertCreated();

        $this->assertSame([$this->karim->id], Commentaire::first()->mentions()->pluck('utilisateurs.id')->all());
        Notification::assertSentTo($this->karim, MentionCommentaire::class);
        Notification::assertNotSentTo($this->omar, MentionCommentaire::class);

        // L'e-mail se construit bien, avec l'extrait du message et le lien vers l'onglet Échanges
        $html = (string) (new MentionCommentaire(Commentaire::first(), $this->sara))->toMail($this->karim)->render();
        $this->assertStringContainsString('tu peux prendre le pain', $html);
        $this->assertStringContainsString('onglet=echanges', $html);
    }

    public function test_suppression_par_l_auteur_ou_l_organisateur(): void
    {
        $this->actingAs($this->karim)->postJson($this->url(), ['contenu' => 'Mon message'])->assertCreated();
        $message = Commentaire::first();

        $this->actingAs($this->omar)->deleteJson('/commentaires/'.$message->id)->assertForbidden();
        $this->actingAs($this->sara)->deleteJson('/commentaires/'.$message->id)->assertOk();
        $this->assertSame(0, Commentaire::count());
    }

    public function test_signaler_un_message_une_seule_fois(): void
    {
        $this->actingAs($this->karim)->postJson($this->url(), ['contenu' => 'Message gênant'])->assertCreated();
        $message = Commentaire::first();
        $adresse = '/commentaires/'.$message->id.'/signaler';

        $this->actingAs($this->karim)->postJson($adresse, ['motif' => 'Test'])->assertStatus(422); // son propre message
        $this->actingAs($this->sara)->postJson($adresse, ['motif' => 'Propos déplacés'])->assertCreated();
        $this->actingAs($this->sara)->postJson($adresse, ['motif' => 'Encore'])->assertStatus(422);
        $this->assertDatabaseHas('signalements', ['commentaire_id' => $message->id, 'statut' => 'ouvert']);
    }

    public function test_les_commentaires_d_une_photo_restent_sur_la_photo(): void
    {
        $media = new Media;
        $media->evenement_id = $this->evenement->id;
        $media->auteur_id = $this->sara->id;
        $media->type = 'photo';
        $media->format = 'jpg';
        $media->fichier = 'https://media.test/medias/1/photo.jpg';
        $media->taille = 1000;
        $media->save();

        $this->actingAs($this->karim)->postJson($this->url().'?media_id='.$media->id, ['contenu' => 'Belle photo'])->assertCreated();

        $this->actingAs($this->karim)->getJson($this->url())->assertJsonCount(0, 'commentaires');
        $this->actingAs($this->karim)->getJson($this->url().'?media_id='.$media->id)->assertJsonPath('commentaires.0.contenu', 'Belle photo');
        $this->actingAs($this->karim)->getJson($this->url().'?media_id=9999')->assertNotFound();
        $this->actingAs($this->karim)->getJson('/evenements/'.$this->evenement->id.'/medias')->assertJsonPath('medias.0.nb_commentaires', 1);
    }
}
