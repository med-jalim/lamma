<?php

namespace App\Notifications;

use App\Models\Commentaire;
use App\Models\Utilisateur;
use App\Notifications\Concerns\AvecDesinscription;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Str;

/*
  COM-03 : prévenir une personne citée avec @ dans un commentaire.
  Le lien ouvre l'onglet « Échanges » de l'événement (ou l'album, si on parle d'une photo).
*/
class MentionCommentaire extends Notification implements ShouldQueue
{
    use AvecDesinscription, Queueable;

    public function __construct(
        public Commentaire $commentaire,
        public Utilisateur $auteur,
    ) {}

    public function via($notifiable): array
    {
        return ['mail'];
    }

    public function toMail($notifiable): MailMessage
    {
        $evenement = $this->commentaire->evenement;
        $onglet = $this->commentaire->media_id ? 'album' : 'echanges';

        return $this->avecDesinscription((new MailMessage)
            ->subject($this->auteur->prenom.' vous a cité dans « '.$evenement->titre.' »')
            ->view('emails.mention', [
                'auteur' => $this->auteur->prenom,
                'evenement' => $evenement->titre,
                'extrait' => Str::limit($this->commentaire->contenu, 280),
                'lien' => config('app.frontend_url').'/evenements/'.$evenement->id.'?onglet='.$onglet,
            ]));
    }
}
