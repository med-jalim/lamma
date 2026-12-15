<?php

namespace App\Notifications;

use App\Models\Evenement;
use App\Models\Invitation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/*
  INV-07 : une place s'est libérée, l'invité qui était en liste d'attente est confirmé.
  L'invité n'a pas forcément de compte : on l'adresse directement par son e-mail
  (Notification::route('mail', ...)).
*/
class PlaceLiberee extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Evenement $evenement,
        public Invitation $invitation,
    ) {}

    public function via($notifiable): array
    {
        return ['mail'];
    }

    public function toMail($notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Une place s\'est libérée : '.$this->evenement->titre)
            ->view('emails.place-liberee', [
                'evenement' => $this->evenement,
                'organisateur' => $this->evenement->organisateur->prenom,
                'lien' => $this->invitation->lienPersonnel(),
            ]);
    }
}
