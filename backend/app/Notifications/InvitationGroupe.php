<?php

namespace App\Notifications;

use App\Models\Groupe;
use App\Models\Utilisateur;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/*
  GRP-02 : l'e-mail envoyé à une personne sans compte Lamma qu'on veut ajouter à un groupe.
  Il contient le lien du groupe : après avoir créé son compte, elle le rejoint en un clic.
*/
class InvitationGroupe extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public Groupe $groupe,
        public Utilisateur $auteur,
    ) {}

    public function via($notifiable): array
    {
        return ['mail'];
    }

    public function toMail($notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject($this->auteur->prenom.' vous ajoute au groupe « '.$this->groupe->nom.' »')
            ->view('emails.invitation-groupe', [
                'groupe' => $this->groupe,
                'auteur' => $this->auteur->prenom,
                'lien' => $this->groupe->lienAdhesion(),
            ]);
    }
}
