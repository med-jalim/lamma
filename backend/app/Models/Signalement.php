<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/*
  Modèle SIGNALEMENT (MED-06, ADM-02) : un contenu signalé par un utilisateur.
  Il vise un seul contenu (un média, un commentaire ou un événement). Un administrateur le traite ensuite.
*/
class Signalement extends Model
{
    protected $table = 'signalements';

    protected $fillable = ['motif'];

    protected function casts(): array
    {
        return ['date_traitement' => 'datetime'];
    }

    public function auteur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'auteur_id');
    }

    public function commentaire(): BelongsTo
    {
        return $this->belongsTo(Commentaire::class);
    }

    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class);
    }

    public function evenement(): BelongsTo
    {
        return $this->belongsTo(Evenement::class);
    }

    // L'administrateur qui a traité le signalement (TRAITER)
    public function moderateur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'moderateur_id');
    }

    // Le contenu visé : exactement une des trois colonnes est remplie (contrainte X du MLD)
    public function cible(): Media|Commentaire|Evenement|null
    {
        return $this->media ?? $this->commentaire ?? $this->evenement;
    }
}
