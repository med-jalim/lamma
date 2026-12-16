<?php

namespace Tests\Feature;

use App\Models\Categorie;
use App\Models\Evenement;
use App\Models\Utilisateur;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

/*
  Tests automatiques du tableau de bord (DSH-01, DSH-02, DSH-03).
*/
class TableauDeBordTest extends TestCase
{
    use RefreshDatabase;

    private function creerUtilisateur(string $email): Utilisateur
    {
        $utilisateur = Utilisateur::create(['nom' => 'Test', 'prenom' => ucfirst(strtok($email, '@')), 'email' => $email, 'password' => 'MotDePasse1']);
        $utilisateur->markEmailAsVerified();

        return $utilisateur;
    }

    private function creerEvenement(Utilisateur $organisateur, string $titre, string $date, string $statut = 'publie'): Evenement
    {
        $categorie = Categorie::firstOrCreate(['libelle' => 'Repas'], ['icone' => 'utensils']);
        $evenement = new Evenement(['categorie_id' => $categorie->id, 'titre' => $titre, 'date_debut' => $date, 'lieu_nom' => 'Chez nous']);
        $evenement->organisateur_id = $organisateur->id;
        $evenement->statut = $statut;
        $evenement->save();

        return $evenement;
    }

    public function test_le_tableau_de_bord_montre_mes_prochains_evenements_invitations_et_taches(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $karim = $this->creerUtilisateur('karim@test.ma');

        $monDiner = $this->creerEvenement($sara, 'Dîner de Sara', now()->addDays(3)->format('Y-m-d H:i'));
        $this->creerEvenement($sara, 'Fête passée', now()->subDays(10)->format('Y-m-d H:i'), 'termine');
        $monDiner->taches()->create(['titre' => 'Acheter le pain', 'responsable_id' => $sara->id, 'statut' => 'a_faire']);

        // Karim invite Sara ; elle n'a pas encore répondu
        $fete = $this->creerEvenement($karim, 'Anniversaire de Karim', now()->addDays(8)->format('Y-m-d H:i'));
        $fete->invitations()->forceCreate(['email' => 'sara@test.ma', 'jeton' => Str::random(40)]);

        // Un événement de Karim où Sara n'est pas invitée : elle ne doit pas le voir
        $this->creerEvenement($karim, 'Secret de Karim', now()->addDays(5)->format('Y-m-d H:i'));

        $reponse = $this->actingAs($sara)->getJson('/tableau-de-bord')->assertOk();

        $this->assertSame(['Dîner de Sara', 'Anniversaire de Karim'], collect($reponse->json('prochains'))->pluck('titre')->all());
        $this->assertSame('Anniversaire de Karim', $reponse->json('invitations.0.titre'));
        $this->assertSame('Karim', $reponse->json('invitations.0.organisateur'));
        $this->assertSame('Acheter le pain', $reponse->json('taches.0.titre'));
        // Le dîner et la fête passée (terminée) : 2 événements organisés
        $this->assertSame(2, $reponse->json('statistiques.evenements_organises'));
    }

    public function test_les_statistiques_comptent_mes_evenements_participations_et_taches(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $karim = $this->creerUtilisateur('karim@test.ma');

        $this->creerEvenement($sara, 'Publié', now()->addDays(2)->format('Y-m-d H:i'));
        $this->creerEvenement($sara, 'Brouillon', now()->addDays(4)->format('Y-m-d H:i'), 'brouillon'); // pas compté
        $fete = $this->creerEvenement($karim, 'Fête', now()->addDays(6)->format('Y-m-d H:i'));
        $fete->invitations()->forceCreate(['email' => 'sara@test.ma', 'jeton' => Str::random(40), 'statut' => 'confirmee']);
        $fete->taches()->create(['titre' => 'Dessert', 'responsable_id' => $sara->id, 'statut' => 'terminee']);

        $this->actingAs($sara)->getJson('/tableau-de-bord')
            ->assertJsonPath('statistiques.evenements_organises', 1)
            ->assertJsonPath('statistiques.participations', 1)
            ->assertJsonPath('statistiques.taches_terminees', 1)
            ->assertJsonCount(0, 'invitations'); // elle a déjà répondu
    }

    public function test_le_calendrier_renvoie_seulement_les_evenements_de_la_periode(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');
        $this->creerEvenement($sara, 'En janvier', '2027-01-15 20:00');
        $this->creerEvenement($sara, 'En février', '2027-02-10 20:00');

        $this->actingAs($sara)->getJson('/calendrier?debut=2027-01-01&fin=2027-01-31')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.titre', 'En janvier')
            ->assertJsonPath('0.organise', true);
    }

    public function test_le_calendrier_demande_des_dates_valides(): void
    {
        $sara = $this->creerUtilisateur('sara@test.ma');

        $this->actingAs($sara)->getJson('/calendrier?debut=2027-02-01&fin=2027-01-01')
            ->assertStatus(422)->assertJsonValidationErrors('fin');
    }
}
