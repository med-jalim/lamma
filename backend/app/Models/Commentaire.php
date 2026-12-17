<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/*
  Modèle COMMENTAIRE (COM) : un message sur un événement, ou sur une photo de l'album.
  - parent : le commentaire auquel on répond (une réponse n'a jamais elle-même de réponses : un seul niveau)
  - mentions : les personnes citées avec @ (MENTIONNER)
*/
class Commentaire extends Model
{
    protected $table = 'commentaires';

    protected $fillable = ['contenu'];

    protected function casts(): array
    {
        return ['epingle' => 'boolean'];
    }

    public function evenement(): BelongsTo
    {
        return $this->belongsTo(Evenement::class);
    }

    public function auteur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'auteur_id');
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(Commentaire::class, 'parent_id');
    }

    // Les réponses (REPONDRE), de la plus ancienne à la plus récente, comme une conversation
    public function reponses(): HasMany
    {
        return $this->hasMany(Commentaire::class, 'parent_id')->where('statut', 'publie')->oldest('id');
    }

    public function mentions(): BelongsToMany
    {
        return $this->belongsToMany(Utilisateur::class, 'mentions');
    }

    public function signalements(): HasMany
    {
        return $this->hasMany(Signalement::class);
    }
}
