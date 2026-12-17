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
  NOT-02 : le rappel la veille de l'événement, pour les personnes qui viennent.
  $invitation : celle de l'invité (son lien personnel marche même sans compte) ; null pour un organisateur.
*/
class RappelVeille extends Notification implements ShouldQueue
{
    use AvecDesinscription, Queueable;

    public function __construct(
        public Evenement $evenement,
        public ?Invitation $invitation = null,
    ) {}

    public function via($notifiable): array
    {
        return ['mail'];
    }

    public function toMail($notifiable): MailMessage
    {
        return $this->avecDesinscription((new MailMessage)
            ->subject('C\'est demain : '.$this->evenement->titre)
            ->view('emails.rappel-veille', [
                'evenement' => $this->evenement,
                'lien' => $this->invitation?->lienPersonnel() ?? config('app.frontend_url').'/evenements/'.$this->evenement->id,
            ]));
    }
}
