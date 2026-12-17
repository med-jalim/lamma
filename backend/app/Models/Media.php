<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/*
  Modèle MEDIA (MED) : une photo ou une vidéo de l'album d'un événement.
  Le fichier est dans Cloudflare R2 ; ici on garde son adresse, sa taille et son format.
*/
class Media extends Model
{
    protected $table = 'medias';

    // Rien n'est rempli en masse : le contrôleur renseigne chaque colonne lui-même, après vérification
    protected $fillable = [];

    public function evenement(): BelongsTo
    {
        return $this->belongsTo(Evenement::class);
    }

    public function auteur(): BelongsTo
    {
        return $this->belongsTo(Utilisateur::class, 'auteur_id');
    }

    // Les personnes qui aiment ce média (AIMER)
    public function likes(): BelongsToMany
    {
        return $this->belongsToMany(Utilisateur::class, 'media_likes')->withPivot('created_at');
    }

    // Les commentaires sur ce média (COMMENTER_MEDIA, MED-05)
    public function commentaires(): HasMany
    {
        return $this->hasMany(Commentaire::class);
    }

    public function signalements(): HasMany
    {
        return $this->hasMany(Signalement::class);
    }
}
