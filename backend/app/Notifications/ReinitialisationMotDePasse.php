<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;

/*
  E-mail « Mot de passe oublié » (AUT-04), en français.
  Le lien ouvre la page de React, qui enverra ensuite le jeton et le nouveau mot de passe à l'API.
*/
class ReinitialisationMotDePasse extends ResetPassword implements ShouldQueue
{
    use Queueable;

    public function toMail($notifiable): MailMessage
    {
        $lien = config('app.frontend_url').'/reinitialiser-mot-de-passe'
            .'?token='.$this->token
            .'&email='.urlencode($notifiable->email);

        return (new MailMessage)
            ->subject('Lamma : réinitialisation de votre mot de passe')
            ->greeting('Bonjour '.$notifiable->prenom.' !')
            ->line('Vous avez demandé à changer votre mot de passe.')
            ->action('Choisir un nouveau mot de passe', $lien)
            ->line('Ce lien est valable 60 minutes. Si vous n\'avez rien demandé, ignorez cet e-mail.')
            ->salutation('L\'équipe Lamma');
    }
}
