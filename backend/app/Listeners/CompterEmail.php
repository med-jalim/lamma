<?php

namespace App\Listeners;

use App\Models\EmailEnvoye;
use Illuminate\Mail\Events\MessageSent;

/*
  ADM-03 : compter les e-mails envoyés.
  Laravel déclenche l'événement MessageSent après chaque e-mail parti ; Laravel trouve tout seul
  cet écouteur (dossier app/Listeners, type de l'argument de handle).
*/
class CompterEmail
{
    public function handle(MessageSent $evenement): void
    {
        EmailEnvoye::create(['sujet' => mb_substr($evenement->message->getSubject() ?? '(sans sujet)', 0, 255)]);
    }
}
