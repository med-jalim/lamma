<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

// Modèle TACHE
class Tache extends Model
{
    protected $table = 'taches';

    protected $fillable = ['titre', 'description', 'echeance', 'priorite', 'statut', 'responsable_id'];

    protected function casts(): array
    {
        return ['echeance' => 'datetime'];
    }

    public function evenement(): BelongsTo
    {
        return $this->belongsTo(Evenement::class);
    }

    // Vide si la tâche est libre (personne ne l'a encore prise)
    public function responsable(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'responsable_id');
    }
}
