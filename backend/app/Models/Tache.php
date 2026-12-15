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
        return ['echeance' => 'datetime', 'date_rappel' => 'datetime'];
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

    // Vrai si personne ne s'occupe encore de la tâche (TAC-02)
    public function estLibre(): bool
    {
        return $this->responsable_id === null;
    }

    // Vrai si cet utilisateur est le responsable de la tâche
    public function estConfieeA(Utilisateur $utilisateur): bool
    {
        return $this->responsable_id === $utilisateur->id;
    }
}
