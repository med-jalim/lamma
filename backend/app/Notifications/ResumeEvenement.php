<?php

namespace App\Notifications;

use App\Models\Evenement;
use App\Notifications\Concerns\AvecDesinscription;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/*
  NOT-02 : le résumé envoyé quand l'événement est terminé, avec le lien vers l'album.
  $nbPhotos : combien de photos sont déjà dans l'album à ce moment-là.
*/
class ResumeEvenement extends Notification implements ShouldQueue
{
    use AvecDesinscription, Queueable;

    public function __construct(
        public Evenement $evenement,
        public int $nbPhotos,
        public int $nbPresents,
    ) {}

    public function via($notifiable): array
    {
        return ['mail'];
    }

    public function toMail($notifiable): MailMessage
    {
        return $this->avecDesinscription((new MailMessage)
            ->subject('Merci d\'être venu à « '.$this->evenement->titre.' »')
            ->view('emails.resume', [
                'evenement' => $this->evenement,
                'nbPhotos' => $this->nbPhotos,
                'nbPresents' => $this->nbPresents,
                'lien' => config('app.frontend_url').'/evenements/'.$this->evenement->id.'?onglet=album',
            ]));
    }
}
