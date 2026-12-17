<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/*
  Modèle REMBOURSEMENT (BUD-04) : l'argent est rendu en dehors de Lamma (espèces, virement),
  puis on le déclare ici pour mettre les soldes à jour.
*/
class Remboursement extends Model
{
    protected $table = 'remboursements';

    protected $fillable = ['montant', 'date_remboursement'];

    protected function casts(): array
    {
        return [
            'montant' => 'decimal:2',
            'date_remboursement' => 'date:Y-m-d',
        ];
    }

    // Celui qui rend l'argent (VERSER)
    public function payeur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'payeur_id');
    }

    // Celui qui le reçoit (ENCAISSER)
    public function beneficiaire(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'beneficiaire_id');
    }
}
