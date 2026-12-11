<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// Modèle MODELE_TACHE : une tâche proposée pour une catégorie d'événement
class ModeleTache extends Model
{
    protected $table = 'modeles_taches';

    public $timestamps = false;

    protected $fillable = ['categorie_id', 'titre'];

    public function categorie(): BelongsTo
    {
        return $this->belongsTo(Categorie::class);
    }
}
