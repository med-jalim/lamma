<?php

namespace App\Notifications;

use App\Models\Evenement;
use App\Models\Invitation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/*
  INV-02 : l'e-mail d'invitation, avec les trois réponses possibles.
  L'invité n'a pas forcément de compte : on l'adresse directement par son e-mail
  (Notification::route('mail', ...)).
*/
class InvitationRecue extends Notification implements ShouldQueue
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
            ->subject($this->evenement->organisateur->prenom.' vous invite : '.$this->evenement->titre)
            // Le nom de l'organisateur s'affiche dans la boîte de réception ; l'adresse reste celle de Lamma
            ->from(config('mail.from.address'), $this->evenement->organisateur->prenom.' via Lamma')
            ->view(['html' => 'emails.invitation', 'text' => 'emails.invitation-texte'], [
                'relance' => false,
                'evenement' => $this->evenement,
                'organisateur' => $this->evenement->organisateur->prenom,
                'lien' => $this->invitation->lienPersonnel(),
            ]);
    }
}
