<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

// Modèle CATEGORIE
class Categorie extends Model
{
    protected $table = 'categories';

    public $timestamps = false; // pas de created_at / updated_at dans cette table

    protected $fillable = ['libelle', 'icone'];

    public function evenements(): HasMany
    {
        return $this->hasMany(Evenement::class);
    }

    // Les modèles de tâches proposés pour cette catégorie (PROPOSER_MODELE)
    public function modelesTaches(): HasMany
    {
        return $this->hasMany(ModeleTache::class);
    }
}
