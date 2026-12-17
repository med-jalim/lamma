<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/*
  Modèle DEPENSE (BUD-02) : un achat fait pour l'événement.
  Il est partagé à parts égales entre les personnes concernées (PARTAGER).
*/
class Depense extends Model
{
    protected $table = 'depenses';

    protected $fillable = ['libelle', 'montant', 'date_depense', 'categorie_depense_id'];

    protected function casts(): array
    {
        return [
            'montant' => 'decimal:2',
            'date_depense' => 'date:Y-m-d',
        ];
    }

    public function evenement(): BelongsTo
    {
        return $this->belongsTo(Evenement::class);
    }

    // Celui qui a payé (PAYER)
    public function payeur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'payeur_id');
    }

    public function categorie(): BelongsTo
    {
        return $this->belongsTo(CategorieDepense::class, 'categorie_depense_id');
    }

    // Les personnes qui partagent la dépense (PARTAGER)
    public function concernes(): BelongsToMany
    {
        return $this->belongsToMany(Utilisateur::class, 'depense_participants');
    }
}
