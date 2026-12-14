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
            ->subject('Lamma : choisissez un nouveau mot de passe')
            ->view('emails.reinitialisation', ['prenom' => $notifiable->prenom, 'lien' => $lien]);
    }
}
