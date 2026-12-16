<?php

namespace App\Support;

use App\Models\Evenement;
use Carbon\Carbon;
use Illuminate\Http\Response;

/*
  EVT-11 : fichier .ics pour « Ajouter à mon agenda ».
  Le format iCalendar (norme RFC 5545) est compris par Google Agenda, Apple Calendrier et Outlook.
  C'est un simple fichier texte : une ligne « NOM:valeur » par information.
*/
class Calendrier
{
    // Renvoie le fichier .ics d'un événement, prêt à être téléchargé
    public static function telecharger(Evenement $evenement, string $lien): Response
    {
        abort_if($evenement->date_debut === null, 422, 'Cet événement n\'a pas encore de date.');

        return response(self::contenu($evenement, $lien), 200, [
            'Content-Type' => 'text/calendar; charset=utf-8',
            'Content-Disposition' => 'attachment; filename="lamma-evenement-'.$evenement->id.'.ics"',
        ]);
    }

    public static function contenu(Evenement $evenement, string $lien): string
    {
        // Sans heure de fin, on compte 3 heures
        $fin = $evenement->date_fin ?? $evenement->date_debut->copy()->addHours(3);
        $lieu = collect([$evenement->lieu_nom, $evenement->lieu_adresse])->filter()->implode(', ');

        $lignes = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Lamma//Evenements//FR',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'BEGIN:VEVENT',
            // UID : identifiant unique ; s'il est téléchargé deux fois, l'agenda met à jour au lieu de doubler
            'UID:evenement-'.$evenement->id.'@uselamma.com',
            'DTSTAMP:'.self::dateUtc(now(), 'UTC'),
            'DTSTART:'.self::dateUtc($evenement->date_debut, $evenement->fuseau),
            'DTEND:'.self::dateUtc($fin, $evenement->fuseau),
            'SUMMARY:'.self::texte($evenement->titre),
            'DESCRIPTION:'.self::texte(trim(($evenement->description ?? '')."\n\n".$lien)),
            'URL:'.$lien,
            // Un événement annulé est barré dans l'agenda
            'STATUS:'.($evenement->statut === 'annule' ? 'CANCELLED' : 'CONFIRMED'),
        ];
        if ($lieu !== '') {
            $lignes[] = 'LOCATION:'.self::texte($lieu);
        }
        $lignes[] = 'END:VEVENT';
        $lignes[] = 'END:VCALENDAR';

        // La norme demande des fins de ligne \r\n et des lignes de 75 octets au plus
        return implode("\r\n", array_map([self::class, 'plier'], $lignes))."\r\n";
    }

    /*
      Les dates sont enregistrées à l'heure locale de l'événement (ex. 21:00 à Casablanca).
      Le décalage avec l'heure universelle vient de la base des fuseaux de PHP (elle connaît aussi le Ramadan).
      On les convertit en heure universelle (UTC, le « Z » final) : chaque agenda l'affiche ensuite
      à l'heure de la personne, même si elle vit dans un autre pays.
    */
    private static function dateUtc(Carbon $date, string $fuseau): string
    {
        return Carbon::parse($date->format('Y-m-d H:i:s'), $fuseau)->utc()->format('Ymd\THis\Z');
    }

    // Dans un texte .ics, les caractères \ ; , et les retours à la ligne doivent être « échappés »
    private static function texte(string $valeur): string
    {
        return str_replace(['\\', ';', ',', "\r\n", "\n"], ['\\\\', '\;', '\\,', '\\n', '\\n'], $valeur);
    }

    // Une ligne trop longue est coupée ; la suite commence par un espace (règle de la norme)
    private static function plier(string $ligne): string
    {
        $morceaux = [];
        while (strlen($ligne) > 75) {
            // mb_strcut coupe sans casser une lettre accentuée (qui prend 2 octets)
            $morceau = mb_strcut($ligne, 0, 75, 'UTF-8');
            $morceaux[] = $morceau;
            $ligne = ' '.substr($ligne, strlen($morceau));
        }
        $morceaux[] = $ligne;

        return implode("\r\n", $morceaux);
    }
}
