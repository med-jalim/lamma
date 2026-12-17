<?php

namespace App\Models;

use App\Notifications\ReinitialisationMotDePasse;
use App\Notifications\VerificationEmail;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/*
  Modèle UTILISATEUR.
  - Authenticatable : il peut se connecter.
  - MustVerifyEmail : son adresse e-mail doit être vérifiée.
  - HasApiTokens (Sanctum) : il reçoit un jeton de connexion.
*/
class Utilisateur extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens, Notifiable;

    protected $table = 'utilisateurs';

    // Colonnes que l'on peut remplir en une fois (protection contre l'envoi de champs non prévus)
    protected $fillable = [
        'nom', 'prenom', 'email', 'password',
        'photo', 'bio', 'telephone', 'fuseau', 'langue',
    ];

    // Colonnes jamais renvoyées dans les réponses JSON
    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed', // le mot de passe est haché automatiquement
        ];
    }

    // Les événements que j'organise (ORGANISER)
    public function evenementsOrganises(): HasMany
    {
        return $this->hasMany(Evenement::class, 'organisateur_id');
    }

    // Les événements où je suis co-organisateur (CO_ORGANISER)
    public function evenementsCoOrganises(): BelongsToMany
    {
        return $this->belongsToMany(Evenement::class, 'co_organisateurs')->withTimestamps();
    }

    // Les invitations que j'ai reçues (RECEVOIR)
    public function invitations(): HasMany
    {
        return $this->hasMany(Invitation::class);
    }

    // Mes groupes de proches (APPARTENIR), avec mon rôle dans chacun
    public function groupes(): BelongsToMany
    {
        return $this->belongsToMany(Groupe::class, 'groupe_membres')->withPivot('role')->withTimestamps();
    }

    // Les tâches dont je suis responsable (ASSIGNER)
    public function taches(): HasMany
    {
        return $this->hasMany(Tache::class, 'responsable_id');
    }

    // Envoie notre e-mail de vérification en français (à la place de celui de Laravel)
    /*
      AUT-06 : ses choix par type de notification (PREFERER).
      Une ligne n'existe que pour un type qu'il a changé ; sinon tout est activé.
    */
    public function preferencesNotification(): BelongsToMany
    {
        return $this->belongsToMany(TypeNotification::class, 'preferences_notification')
            ->withPivot('par_email', 'dans_app');
    }

    // NOT-01 : son centre de notifications (« notifications() » est déjà pris par Laravel pour son propre système)
    public function notificationsRecues(): HasMany
    {
        return $this->hasMany(Notification::class);
    }

    public function sendEmailVerificationNotification(): void
    {
        $this->notify(new VerificationEmail);
    }

    // Envoie notre e-mail de réinitialisation en français
    public function sendPasswordResetNotification($token): void
    {
        $this->notify(new ReinitialisationMotDePasse($token));
    }

    public function estAdmin(): bool
    {
        return $this->role === 'admin';
    }
}
