<?php

namespace App\Notifications\Concerns;

use Illuminate\Notifications\Messages\MailMessage;

/*
  NOT-03 : le lien « Ne plus recevoir ces e-mails » des e-mails non essentiels.
  Prevenir remplit $lienDesinscription ; l'e-mail appelle avecDesinscription() sur son message :
  - le lien s'affiche en bas de l'e-mail (layout.blade.php)
  - l'en-tête List-Unsubscribe permet à Gmail ou Outlook d'afficher leur propre bouton « Se désabonner »
*/
trait AvecDesinscription
{
    public ?string $lienDesinscription = null;

    protected function avecDesinscription(MailMessage $message): MailMessage
    {
        if ($this->lienDesinscription === null) {
            return $message;
        }

        $lien = $this->lienDesinscription;
        $message->viewData['desinscription'] = $lien;

        return $message->withSymfonyMessage(function ($email) use ($lien) {
            $email->getHeaders()->addTextHeader('List-Unsubscribe', '<'.$lien.'>');
            $email->getHeaders()->addTextHeader('List-Unsubscribe-Post', 'List-Unsubscribe=One-Click');
        });
    }
}
