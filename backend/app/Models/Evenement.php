<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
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
            // Enregistrées au format standard « 2026-12-20 19:00:00 » pour pouvoir les comparer.
            // EvenementResource les renvoie à React au format « 2026-12-20T19:00 ».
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

    // Vrai si l'utilisateur est l'organisateur principal (celui qui a créé l'événement)
    public function estCreePar(Utilisateur $utilisateur): bool
    {
        return $this->organisateur_id === $utilisateur->id;
    }

    // Vrai si l'utilisateur a reçu une invitation à cet événement
    public function aInvite(Utilisateur $utilisateur): bool
    {
        return $this->invitations()
            ->where(fn ($requete) => $requete->where('utilisateur_id', $utilisateur->id)->orWhere('email', $utilisateur->email))
            ->exists();
    }

    /*
      Opération O4 : un événement ne peut être publié que s'il a un titre, des dates et un lieu.
      Renvoie la liste des informations manquantes (vide = l'événement est complet).
    */
    public function informationsManquantes(): array
    {
        $manquantes = [];
        if (! $this->date_debut) {
            $manquantes[] = 'la date de début';
        }
        if (! $this->date_fin) {
            $manquantes[] = 'la date de fin';
        }
        if (! $this->lieu_nom) {
            $manquantes[] = 'le lieu';
        }

        return $manquantes;
    }

    // Statuts dans lesquels l'événement peut encore être modifié
    // Les invités à prévenir d'un changement : tous, sauf ceux qui ont refusé
    public function invitationsAPrevenir(): Collection
    {
        return $this->invitations()->where('statut', '!=', 'declinee')->get();
    }

    // Date lisible en français pour les e-mails, par exemple « samedi 20 décembre 2026 à 19h30 »
    public function dateEnClair(): string
    {
        if ($this->date_debut === null) {
            return 'Date à définir';
        }

        return $this->date_debut->locale('fr')->translatedFormat('l j F Y \à H\hi');
    }

    public function estModifiable(): bool
    {
        return in_array($this->statut, ['brouillon', 'publie', 'en_cours']);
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
