<?php

namespace App\Models;

use App\Notifications\ReinitialisationMotDePasse;
use App\Support\Fichiers;
use App\Notifications\VerificationEmail;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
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

    // Les options choisies dans les sondages (VOTER)
    public function votes(): BelongsToMany
    {
        return $this->belongsToMany(OptionSondage::class, 'votes', 'utilisateur_id', 'option_id');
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

    /*
      AUT-08 et ADM-01 : supprimer un compte.
      On ne supprime pas la ligne : les événements passés, les tâches et les réponses restent utiles aux autres.
      On efface donc tout ce qui permet de reconnaître la personne (anonymisation).
      Une transaction : soit tout est fait, soit rien (pas de compte à moitié anonymisé).
    */
    public function anonymiser(): void
    {
        $photo = $this->photo;

        DB::transaction(function () {
            // 1. Ses brouillons : personne d'autre ne les voit, on les supprime
            $this->evenementsOrganises()->where('statut', 'brouillon')->delete();

            // 2. Il n'est plus co-organisateur nulle part
            $this->evenementsCoOrganises()->detach();

            // 3. Ses réponses restent (les places comptées), mais sans son adresse e-mail
            foreach ($this->invitations as $invitation) {
                $invitation->forceFill(['email' => 'supprime-'.$invitation->id.'@lamma.invalid'])->save();
            }

            // 4. Le compte lui-même : plus de nom, d'e-mail, de photo ni de mot de passe utilisable
            $this->forceFill([
                'nom' => 'supprimé',
                'prenom' => 'Compte',
                'email' => 'supprime-'.$this->id.'@lamma.invalid',
                'password' => Str::random(40), // haché automatiquement : plus personne ne le connaît
                'photo' => null,
                'bio' => null,
                'telephone' => null,
                'statut_compte' => 'supprime',
            ])->save();

            // 5. Tous ses jetons de connexion ne marchent plus (sur tous ses appareils)
            $this->tokens()->delete();
        });

        // 6. Sa photo est effacée de R2 (après la transaction : seulement si tout a réussi)
        Fichiers::supprimer($photo);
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
