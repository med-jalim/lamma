<?php

namespace App\Notifications;

use App\Models\Evenement;
use App\Models\Invitation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/*
  E-mail envoyé à un invité quand la date ou le lieu change (EVT-04).
  L'invité n'a pas forcément de compte : on l'adresse directement par son e-mail
  (Notification::route('mail', ...) dans EvenementController).
*/
class EvenementModifie extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Evenement $evenement,
        public Invitation $invitation,
    ) {}

    // Canal utilisé : l'e-mail
    public function via($notifiable): array
    {
        return ['mail'];
    }

    public function toMail($notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Changement : '.$this->evenement->titre)
            ->view('emails.evenement-modifie', [
                'evenement' => $this->evenement,
                'organisateur' => $this->evenement->organisateur->prenom,
                'lien' => $this->invitation->lienPersonnel(),
            ]);
    }
}
