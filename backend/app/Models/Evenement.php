<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

// Modèle EVENEMENT
class Evenement extends Model
{
    use SoftDeletes; // suppression logique : remplit deleted_at au lieu d'effacer la ligne

    protected $table = 'evenements';

    /*
      Champs que l'organisateur peut remplir.
      statut, jeton_public et organisateur_id n'y sont pas :
      ils sont fixés par le code, jamais par l'utilisateur.
    */
    protected $fillable = [
        'categorie_id', 'titre', 'description', 'date_debut', 'date_fin', 'fuseau',
        'lieu_nom', 'lieu_adresse', 'lien_carte', 'couverture',
        'capacite', 'max_accompagnants', 'visibilite', 'devise', 'budget_prevu',
        'relances_actives', 'recurrence',
    ];

    protected function casts(): array
    {
        return [
            'date_debut' => 'datetime',
            'date_fin' => 'datetime',
            'capacite' => 'integer',
            'max_accompagnants' => 'integer',
            'budget_prevu' => 'decimal:2',
            'relances_actives' => 'boolean',
        ];
    }

    public function organisateur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'organisateur_id');
    }

    public function categorie(): BelongsTo
    {
        return $this->belongsTo(Categorie::class);
    }

    public function coOrganisateurs(): BelongsToMany
    {
        return $this->belongsToMany(Utilisateur::class, 'co_organisateurs')->withTimestamps();
    }

    public function invitations(): HasMany
    {
        return $this->hasMany(Invitation::class);
    }

    public function taches(): HasMany
    {
        return $this->hasMany(Tache::class);
    }

    // Vrai si l'utilisateur est l'organisateur ou un co-organisateur
    public function estOrganisePar(Utilisateur $utilisateur): bool
    {
        if ($this->organisateur_id === $utilisateur->id) {
            return true;
        }

        return $this->coOrganisateurs()->where('utilisateur_id', $utilisateur->id)->exists();
    }

    /*
      Nombre de places occupées : les confirmés plus leurs accompagnants.
      Cette valeur n'est pas stockée, elle se calcule (choix du MCD).
    */
    public function placesOccupees(): int
    {
        $confirmees = $this->invitations()->where('statut', 'confirmee');

        return $confirmees->count() + (int) $confirmees->sum('nb_accompagnants');
    }
}
