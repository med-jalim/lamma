<?php

namespace App\Support;

use App\Models\Evenement;
use App\Models\Notification;
use App\Models\TypeNotification;
use App\Models\Utilisateur;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Notifications\Notification as Email;
use Illuminate\Support\Facades\URL;

/*
  Prévenir quelqu'un (NOT-01, NOT-02, NOT-03, AUT-06). C'est le SEUL endroit qui décide comment :
  1. la personne a un compte et veut le voir « dans l'application » → une ligne dans son centre de notifications
  2. elle veut l'e-mail (ou le type est essentiel) → l'e-mail part, avec un lien de désinscription s'il n'est pas essentiel
  3. elle n'a pas de compte (un invité qui a seulement une adresse) → l'e-mail seulement

  Exemple : Prevenir::personne($karim, 'mention', 'Sara vous a cité dans « Couscous ».', $evenement, new MentionCommentaire(...));
*/
class Prevenir
{
    /*
      $destinataire : un Utilisateur, ou une adresse e-mail (on cherche alors si elle a un compte)
      $code         : le code du type, par exemple « mention » (table types_notification)
      $texte        : la phrase du centre de notifications
      $email        : l'e-mail à envoyer (une classe de app/Notifications), ou null s'il n'y en a pas
    */
    public static function personne(Utilisateur|string $destinataire, string $code, string $texte, ?Evenement $evenement = null, ?Email $email = null): void
    {
        $type = TypeNotification::where('code', $code)->firstOrFail();
        $utilisateur = $destinataire instanceof Utilisateur
            ? $destinataire
            : Utilisateur::where('email', $destinataire)->first();

        // 3. Pas de compte : seulement l'e-mail, à l'adresse donnée
        if ($utilisateur === null) {
            if ($email !== null) {
                (new AnonymousNotifiable)->route('mail', $destinataire)->notify($email);
            }

            return;
        }

        // Ses choix pour ce type (sans ligne enregistrée : tout est activé)
        $choix = $utilisateur->preferencesNotification()->where('type_notification_id', $type->id)->first()?->pivot;
        $dansApp = $choix?->dans_app ?? true;
        $parEmail = $type->essentiel || ($choix?->par_email ?? true);

        // 1. Le centre de notifications
        if ($dansApp) {
            $notification = new Notification(['contenu' => $texte]);
            $notification->utilisateur_id = $utilisateur->id;
            $notification->type_notification_id = $type->id;
            $notification->evenement_id = $evenement?->id;
            $notification->save();
        }

        // 2. L'e-mail, avec le lien de désinscription en un clic si ce n'est pas essentiel (NOT-03)
        if ($email !== null && $parEmail) {
            if (! $type->essentiel && property_exists($email, 'lienDesinscription')) {
                $email->lienDesinscription = URL::signedRoute('desinscription', ['utilisateur' => $utilisateur->id, 'code' => $code]);
            }
            $utilisateur->notify($email);
        }
    }
}
