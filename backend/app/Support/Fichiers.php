<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/*
  Tous les fichiers des utilisateurs passent par ici, et sont rangés dans Cloudflare R2 (disque « r2 »).
  Dans la base de données, on garde seulement l'ADRESSE publique du fichier
  (ex. https://fichiers.uselamma.com/photos/9b2f....jpg), jamais le fichier lui-même.
*/
class Fichiers
{
    private const DISQUE = 'r2';

    // Les seuls dossiers qu'on copie ou supprime : ceux des fichiers envoyés par les utilisateurs.
    // Les images du site (dossier site/, ex. la galerie) sont partagées : on n'y touche jamais.
    private const DOSSIERS_UTILISATEURS = ['photos/', 'couvertures/', 'groupes/', 'justificatifs/'];

    // Le début de l'adresse des photos de la galerie de couvertures
    public static function adresseGalerie(): string
    {
        return Storage::disk(self::DISQUE)->url('site/photos/');
    }

    // Range un fichier envoyé dans un dossier de R2 (ex. « photos ») et renvoie son adresse publique
    public static function envoyer(UploadedFile $fichier, string $dossier): string
    {
        // Un nom unique et impossible à deviner : deux fichiers ne s'écrasent jamais
        $nom = Str::uuid().'.'.$fichier->extension();
        $chemin = Storage::disk(self::DISQUE)->putFileAs($dossier, $fichier, $nom);

        return Storage::disk(self::DISQUE)->url($chemin);
    }

    // Range un contenu déjà en mémoire (utilisé pour déplacer les anciennes images vers R2)
    public static function envoyerContenu(string $contenu, string $extension, string $dossier): string
    {
        $chemin = $dossier.'/'.Str::uuid().'.'.$extension;
        Storage::disk(self::DISQUE)->put($chemin, $contenu);

        return Storage::disk(self::DISQUE)->url($chemin);
    }

    // Copie un de nos fichiers (ex. la couverture d'un événement dupliqué) et renvoie l'adresse de la copie
    public static function copier(?string $adresse, string $dossier): ?string
    {
        $chemin = self::cheminDe($adresse);
        if ($chemin === null) {
            return $adresse; // pas un fichier d'utilisateur (ex. photo de la galerie, partagée) : rien à copier
        }

        $copie = $dossier.'/'.Str::uuid().'.'.pathinfo($chemin, PATHINFO_EXTENSION);
        Storage::disk(self::DISQUE)->copy($chemin, $copie);

        return Storage::disk(self::DISQUE)->url($copie);
    }

    // Supprime un de nos fichiers ; une adresse extérieure (ex. Unsplash) ou vide est ignorée
    public static function supprimer(?string $adresse): void
    {
        $chemin = self::cheminDe($adresse);
        if ($chemin !== null) {
            Storage::disk(self::DISQUE)->delete($chemin);
        }
    }

    /*
      Retrouve le chemin dans R2 à partir de l'adresse publique.
      Ex. « https://fichiers.uselamma.com/photos/abc.jpg » → « photos/abc.jpg »
      Renvoie null si l'adresse ne vient pas de notre bucket, ou si c'est une image du site.
    */
    private static function cheminDe(?string $adresse): ?string
    {
        if ($adresse === null) {
            return null;
        }

        $debut = Storage::disk(self::DISQUE)->url('');
        if (! str_starts_with($adresse, $debut)) {
            return null;
        }

        $chemin = substr($adresse, strlen($debut));
        foreach (self::DOSSIERS_UTILISATEURS as $dossier) {
            if (str_starts_with($chemin, $dossier)) {
                return $chemin;
            }
        }

        return null; // une image du site : ni copiée ni supprimée
    }
}
