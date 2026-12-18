<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Support\Str;

/*
  Modèle GROUPE (GRP) : un groupe de proches, par exemple « La famille » ou « Les amis du lycée ».
  Chaque membre a un rôle : « admin » (gère le groupe) ou « membre ».
*/
class Groupe extends Model
{
    protected $table = 'groupes';

    // L'image et le jeton ne sont pas remplis par un formulaire : le contrôleur les donne lui-même
    protected $fillable = ['nom', 'description'];

    // Le jeton du lien n'est jamais envoyé tel quel : seuls les admins reçoivent le lien (voir le contrôleur)
    protected $hidden = ['jeton_lien'];

    // À la création, chaque groupe reçoit un lien secret pour le rejoindre (GRP-02)
    protected static function booted(): void
    {
        static::creating(function (Groupe $groupe) {
            $groupe->jeton_lien = Str::random(48);
        });

        // EVT-02 : avant de supprimer un groupe, les événements qui lui étaient réservés deviennent privés
        static::deleting(function (Groupe $groupe) {
            Evenement::where('groupe_id', $groupe->id)->update(['visibilite' => 'prive', 'groupe_id' => null]);
        });
    }

    // Les membres du groupe (APPARTENIR), avec leur rôle et leur date d'adhésion
    public function membres(): BelongsToMany
    {
        return $this->belongsToMany(Utilisateur::class, 'groupe_membres')
            ->withPivot('role')
            ->withTimestamps();
    }

    // Les événements auxquels le groupe a été invité (INVITER_GROUPE)
    public function evenements(): BelongsToMany
    {
        return $this->belongsToMany(Evenement::class, 'evenement_groupe')->withTimestamps();
    }

    public function aPourMembre(Utilisateur $utilisateur): bool
    {
        return $this->membres()->whereKey($utilisateur->id)->exists();
    }

    public function aPourAdmin(Utilisateur $utilisateur): bool
    {
        return $this->membres()->whereKey($utilisateur->id)->wherePivot('role', 'admin')->exists();
    }

    // L'adresse à partager pour rejoindre le groupe
    public function lienAdhesion(): string
    {
        return config('app.frontend_url').'/groupes/rejoindre/'.$this->jeton_lien;
    }
}
