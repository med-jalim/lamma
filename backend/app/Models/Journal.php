<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/*
  Modèle JOURNAL (ADM-04) : la trace des actions sensibles.
  Une ligne ne se modifie jamais : on en ajoute une avec Journal::noter().
  Exemple : Journal::noter($admin, 'compte_suspendu', 'Compte de Karim Test (karim@test.ma)');
*/
class Journal extends Model
{
    protected $table = 'journal';

    const UPDATED_AT = null;

    protected $fillable = ['action', 'objet'];

    public static function noter(Utilisateur $qui, string $action, string $objet): void
    {
        $ligne = new Journal(['action' => $action, 'objet' => $objet]);
        $ligne->utilisateur_id = $qui->id;
        $ligne->save();
    }

    public function utilisateur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class);
    }
}
