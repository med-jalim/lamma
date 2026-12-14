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

    // Nombre de places que prend cette invitation : l'invité plus ses accompagnants
    public function places(): int
    {
        return 1 + $this->nb_accompagnants;
    }
}
