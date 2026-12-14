<?php

namespace App\Notifications;

use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;

/*
  E-mail de vérification de l'adresse (AUT-02), en français.
  - On reprend la notification de Laravel (VerifyEmail) qui sait créer le lien signé.
  - ShouldQueue : l'e-mail passe par la file d'attente, l'inscription n'attend pas l'envoi.
*/
class VerificationEmail extends VerifyEmail implements ShouldQueue
{
    use Queueable;

    public function toMail($notifiable): MailMessage
    {
        // verificationUrl() vient de VerifyEmail : lien signé valable 24 h
        $lien = $this->verificationUrl($notifiable);

        // view() : on utilise notre propre mise en page (resources/views/emails)
        return (new MailMessage)
            ->subject('Bienvenue sur Lamma : activez votre compte')
            ->view('emails.verification', ['prenom' => $notifiable->prenom, 'lien' => $lien]);
    }
}
