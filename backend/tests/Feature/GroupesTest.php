<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Evenement;
use App\Models\Groupe;
use App\Models\Utilisateur;
use App\Notifications\InvitationGroupe;
use App\Notifications\InvitationRecue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/*
  Tests automatiques des groupes de proches (GRP-01 à GRP-04).
*/
class GroupesTest extends TestCase
{
    use RefreshDatabase;

    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => ucfirst(strtok($email, '@')), 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    // Sara crée « La famille » ; elle en est l'administratrice
    private function creerGroupe(Utilisateur $admin, array $membres = []): Groupe
    {
        $reponse = $this->actingAs($admin)->postJson('/groupes', ['nom' => 'La famille', 'description' => 'Les cousins et les tantes'])->assertCreated();
        $groupe = Groupe::find($reponse->json('groupe.id'));
        foreach ($membres as $membre) {
            $groupe->membres()->attach($membre->id, ['role' => 'membre']);
        }

        return $groupe;
    }

    // ----- GRP-01 : créer un groupe -----

    public function test_le_createur_devient_administrateur_et_l_image_va_dans_r2(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');

        $reponse = $this->actingAs($sara)->post('/groupes', [
            'nom' => 'La famille',
            'image' => UploadedFile::fake()->create('famille.jpg', 30, 'image/jpeg'),
        ])->assertCreated();

        $reponse->assertJsonPath('groupe.mon_role', 'admin')
            ->assertJsonPath('groupe.membres.0.prenom', 'Sara');
        $this->assertStringContainsString('/groupes/rejoindre/', $reponse->json('groupe.lien'));
        Storage::disk('r2')->assertCount('groupes', 1);
        $this->assertStringContainsString('groupes/', $reponse->json('groupe.image'));

        $this->actingAs($sara)->getJson('/groupes')->assertOk()
            ->assertJsonPath('0.nom', 'La famille')
            ->assertJsonPath('0.nb_membres', 1);
    }

    public function test_un_inconnu_ne_voit_pas_le_groupe_et_un_membre_ne_voit_pas_le_lien(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $karim = $this->creerUtilisateur('karim@test.ma');
        $inconnu = $this->creerUtilisateur('inconnu@test.ma');
        $groupe = $this->creerGroupe($sara, [$karim]);

        $this->actingAs($inconnu)->getJson('/groupes/'.$groupe->id)->assertForbidden();
        $this->actingAs($karim)->getJson('/groupes/'.$groupe->id)->assertOk()->assertJsonPath('lien', null);
        $this->actingAs($karim)->putJson('/groupes/'.$groupe->id, ['nom' => 'Piraté'])->assertForbidden();
    }

    // ----- GRP-02 : ajouter des membres -----

    public function test_ajouter_par_email_une_personne_qui_a_un_compte(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $karim = $this->creerUtilisateur('karim@test.ma');
        $groupe = $this->creerGroupe($sara);

        $this->actingAs($sara)->postJson('/groupes/'.$groupe->id.'/membres', ['email' => 'KARIM@test.ma'])->assertCreated();
        $this->assertTrue($groupe->aPourMembre($karim));

        // Deux fois la même personne : refusé
        $this->actingAs($sara)->postJson('/groupes/'.$groupe->id.'/membres', ['email' => 'karim@test.ma'])->assertUnprocessable();
    }

    public function test_une_personne_sans_compte_recoit_le_lien_par_email(): void
    {
        Notification::fake();
        $sara = $this->creerUtilisateur('sara@test.ma');
        $groupe = $this->creerGroupe($sara);

        $this->actingAs($sara)->postJson('/groupes/'.$groupe->id.'/membres', ['email' => 'tante@test.ma'])->assertOk();

        Notification::assertSentOnDemand(InvitationGroupe::class);
        $this->assertSame(1, $groupe->membres()->count()); // elle n'est pas encore membre
    }

    public function test_rejoindre_avec_le_lien_et_un_nouveau_lien_annule_l_ancien(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $karim = $this->creerUtilisateur('karim@test.ma');
        $nadia = $this->creerUtilisateur('nadia@test.ma');
        $groupe = $this->creerGroupe($sara);

        $this->actingAs($karim)->getJson('/groupes/rejoindre/'.$groupe->jeton_lien)->assertOk()
            ->assertJsonPath('nom', 'La famille')
            ->assertJsonPath('deja_membre', false);
        $this->actingAs($karim)->postJson('/groupes/rejoindre/'.$groupe->jeton_lien)->assertOk();
        $this->assertTrue($groupe->aPourMembre($karim));

        $ancien = $groupe->jeton_lien;
        $this->actingAs($sara)->postJson('/groupes/'.$groupe->id.'/lien')->assertOk();
        $this->actingAs($nadia)->postJson('/groupes/rejoindre/'.$ancien)->assertNotFound();
    }

    public function test_le_groupe_garde_toujours_un_administrateur(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $karim = $this->creerUtilisateur('karim@test.ma');
        $groupe = $this->creerGroupe($sara, [$karim]);

        // Sara ne peut pas se retirer le rôle : elle est la seule admin
        $this->actingAs($sara)->patchJson('/groupes/'.$groupe->id.'/membres/'.$sara->id, ['role' => 'membre'])->assertUnprocessable();

        // Elle nomme Karim admin, puis peut redevenir simple membre
        $this->actingAs($sara)->patchJson('/groupes/'.$groupe->id.'/membres/'.$karim->id, ['role' => 'admin'])->assertOk();
        $this->actingAs($sara)->patchJson('/groupes/'.$groupe->id.'/membres/'.$sara->id, ['role' => 'membre'])->assertOk();
        $this->assertTrue($groupe->aPourAdmin($karim));
        $this->assertFalse($groupe->aPourAdmin($sara));
    }

    // ----- GRP-04 : quitter, retirer, supprimer -----

    public function test_quand_la_seule_admin_part_le_plus_ancien_membre_prend_le_relais(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $karim = $this->creerUtilisateur('karim@test.ma');
        $nadia = $this->creerUtilisateur('nadia@test.ma');
        $groupe = $this->creerGroupe($sara, [$karim]);
        $this->travel(1)->minutes(); // Nadia arrive après Karim
        $groupe->membres()->attach($nadia->id, ['role' => 'membre']);

        $this->actingAs($sara)->postJson('/groupes/'.$groupe->id.'/quitter')->assertOk();

        $this->assertFalse($groupe->aPourMembre($sara));
        $this->assertTrue($groupe->aPourAdmin($karim));
        $this->assertFalse($groupe->aPourAdmin($nadia));
    }

    public function test_le_dernier_membre_qui_part_supprime_le_groupe(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $groupe = $this->creerGroupe($sara);

        $this->actingAs($sara)->postJson('/groupes/'.$groupe->id.'/quitter')->assertOk();

        $this->assertModelMissing($groupe);
    }

    public function test_l_admin_retire_un_membre_et_supprime_le_groupe_avec_son_image(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $karim = $this->creerUtilisateur('karim@test.ma');
        $groupe = $this->creerGroupe($sara, [$karim]);
        $this->actingAs($sara)->post('/groupes/'.$groupe->id.'/image', ['image' => UploadedFile::fake()->create('a.jpg', 30, 'image/jpeg')])->assertOk();

        // Karim (simple membre) ne peut retirer personne
        $this->actingAs($karim)->deleteJson('/groupes/'.$groupe->id.'/membres/'.$sara->id)->assertForbidden();

        $this->actingAs($sara)->deleteJson('/groupes/'.$groupe->id.'/membres/'.$karim->id)->assertOk();
        $this->assertFalse($groupe->aPourMembre($karim));

        $this->actingAs($sara)->deleteJson('/groupes/'.$groupe->id)->assertOk();
        $this->assertModelMissing($groupe);
        Storage::disk('r2')->assertCount('groupes', 0);
    }

    // ----- GRP-03 : inviter tout un groupe -----

    public function test_inviter_tout_un_groupe_en_une_action(): void
    {
        Notification::fake();
        $sara = $this->creerUtilisateur('sara@test.ma');
        $karim = $this->creerUtilisateur('karim@test.ma');
        $nadia = $this->creerUtilisateur('nadia@test.ma');
        $groupe = $this->creerGroupe($sara, [$karim, $nadia]);

        $categorie = Categorie::firstOrCreate(['libelle' => 'Repas'], ['icone' => 'utensils']);
        $evenement = new Evenement(['categorie_id' => $categorie->id, 'titre' => 'Couscous', 'date_debut' => now()->addWeek(), 'lieu_nom' => 'Chez Sara']);
        $evenement->organisateur_id = $sara->id;
        $evenement->statut = 'publie';
        $evenement->save();

        // Sara est membre du groupe, mais on n'invite pas l'organisatrice : 2 invitations
        $this->actingAs($sara)->postJson('/evenements/'.$evenement->id.'/invitations/groupe', ['groupe_id' => $groupe->id])
            ->assertCreated()
            ->assertJsonPath('message', '« La famille » : 2 invitations envoyées.');

        // Karim et Nadia ont un compte : l'e-mail leur est envoyé, et l'invitation apparaît dans leurs notifications
        Notification::assertSentTo([$karim, $nadia], InvitationRecue::class);
        $this->assertSame(1, $karim->notificationsRecues()->count());
        $this->assertTrue($evenement->groupes()->whereKey($groupe->id)->exists());

        // Un groupe dont je ne fais pas partie : refusé
        $autre = $this->creerGroupe($karim);
        $this->actingAs($sara)->postJson('/evenements/'.$evenement->id.'/invitations/groupe', ['groupe_id' => $autre->id])->assertForbidden();
    }
}
