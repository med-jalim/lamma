<?php

namespace App\Notifications;

use App\Models\Evenement;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/*
  E-mail envoyé à un invité quand l'événement est annulé (EVT-05, O7).
  Il contient le motif écrit par l'organisateur.
*/
class EvenementAnnule extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Evenement $evenement) {}

    public function via($notifiable): array
    {
        return ['mail'];
    }

    public function toMail($notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Annulé : '.$this->evenement->titre)
            ->view('emails.evenement-annule', [
                'evenement' => $this->evenement,
                'organisateur' => $this->evenement->organisateur->prenom,
            ]);
    }
}
