<?php

namespace App\Notifications;

use App\Models\Evenement;
use App\Models\Invitation;
use App\Notifications\Concerns\AvecDesinscription;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/*
  INV-06 : relance d'un invité qui n'a pas encore répondu (7 jours puis 2 jours avant).
  L'invité n'a pas forcément de compte : on l'adresse directement par son e-mail
  (Notification::route('mail', ...)).
*/
class RelanceInvitation extends Notification implements ShouldQueue
{
    use AvecDesinscription, Queueable;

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
        return $this->avecDesinscription((new MailMessage)
            ->subject('Vous venez ? '.$this->evenement->titre)
            // Le nom de l'organisateur s'affiche dans la boîte de réception ; l'adresse reste celle de Lamma
            ->from(config('mail.from.address'), $this->evenement->organisateur->prenom.' via Lamma')
            ->view(['html' => 'emails.relance', 'text' => 'emails.invitation-texte'], [
                'relance' => true,
                'evenement' => $this->evenement,
                'organisateur' => $this->evenement->organisateur->prenom,
                'lien' => $this->invitation->lienPersonnel(),
            ]));
    }
}
