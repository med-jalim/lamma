<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// Modèle INVITATION (porte aussi la participation de l'invité)
class Invitation extends Model
{
    protected $table = 'invitations';

    // Seules les informations de la réponse sont remplies par l'invité
    protected $fillable = ['nb_accompagnants', 'regime'];

    // Le jeton est secret : il n'apparaît jamais dans les listes renvoyées par l'API
    protected $hidden = ['jeton'];

    protected function casts(): array
    {
        return [
            'nb_accompagnants' => 'integer',
            'date_envoi' => 'datetime',
            'date_reponse' => 'datetime',
            'date_relance' => 'datetime',
        ];
    }

    public function evenement(): BelongsTo
    {
        return $this->belongsTo(Evenement::class);
    }

    // Peut être vide : l'invité n'a pas forcément de compte
    public function utilisateur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class);
    }

    // Lien personnel de l'invité : il ouvre sa page de réponse, sans compte (module INV)
    public function lienPersonnel(): string
    {
        return config('app.frontend_url').'/invitation/'.$this->jeton;
    }

    // L'organisateur peut relancer un invité sans réponse, mais pas plus d'un e-mail par heure
    public function peutEtreRelancee(): bool
    {
        $dernierEmail = $this->date_relance ?? $this->date_envoi;

        return $this->statut === 'sans_reponse' && ($dernierEmail === null || $dernierEmail->lte(now()->subHour()));
    }

    // Nombre de places que prend cette invitation : l'invité plus ses accompagnants
    public function places(): int
    {
        return 1 + $this->nb_accompagnants;
    }

    /*
      INV-02 à INV-05 et INV-07 : enregistrer la réponse de l'invité.
      $reponse : « confirmee » (je viens), « peut_etre » ou « declinee » (je ne viens pas).
      S'il n'y a plus assez de places, « je viens » devient « liste d'attente ».
    */
    public function repondre(string $reponse, int $accompagnants, ?string $regime): void
    {
        $ancienStatut = $this->statut;

        $this->nb_accompagnants = $accompagnants;
        $this->regime = $regime;

        if ($reponse === 'confirmee' && ! $this->evenement->aDeLaPlacePour($this)) {
            $this->statut = 'liste_attente';
        } else {
            $this->statut = $reponse;
        }

        // L'heure de réponse donne la place dans la file d'attente :
        // quelqu'un qui était déjà en attente garde sa place.
        if (! ($ancienStatut === 'liste_attente' && $this->statut === 'liste_attente')) {
            $this->date_reponse = now();
        }
        $this->save();

        // Si cette personne venait et ne vient plus (ou vient avec moins de monde), des places se libèrent
        if ($ancienStatut === 'confirmee') {
            $this->evenement->promouvoirListeAttente();
        }
    }
}
