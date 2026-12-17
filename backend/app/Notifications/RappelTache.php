<?php

namespace App\Notifications;

use App\Models\Tache;
use App\Notifications\Concerns\AvecDesinscription;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

// TAC-04 : rappel envoyé au responsable d'une tâche, la veille de l'échéance
class RappelTache extends Notification implements ShouldQueue
{
    use AvecDesinscription, Queueable;

    public function __construct(public Tache $tache) {}

    public function via($notifiable): array
    {
        return ['mail'];
    }

    public function toMail($notifiable): MailMessage
    {
        $evenement = $this->tache->evenement;

        return $this->avecDesinscription((new MailMessage)
            ->subject('Rappel : '.$this->tache->titre)
            ->view('emails.rappel-tache', [
                'prenom' => $notifiable->prenom,
                'tache' => $this->tache,
                'evenement' => $evenement,
                'lien' => config('app.frontend_url').'/evenements/'.$evenement->id,
            ]));
    }
}
