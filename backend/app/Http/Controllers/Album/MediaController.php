<?php

namespace App\Http\Controllers\Album;

use App\Http\Controllers\Controller;
use App\Models\Evenement;
use App\Models\Media;
use App\Support\Fichiers;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use ZipStream\CompressionMethod;
use ZipStream\ZipStream;

/*
  L'album d'un événement (MED-01 à MED-06).

  Ajouter des photos se fait en trois temps (opération O17), pour que les fichiers n'encombrent pas notre serveur :
  1. preparer : le navigateur annonce ses fichiers (type, taille) ; le serveur contrôle les limites (MED-03)
     et renvoie, pour chacun, une adresse d'envoi signée vers Cloudflare R2
  2. le navigateur envoie chaque fichier DIRECTEMENT dans R2 (et la miniature qu'il a fabriquée pour une photo)
  3. store : le navigateur confirme ; le serveur vérifie que les fichiers sont bien arrivés, puis enregistre les médias
*/
class MediaController extends Controller
{
    // MED-03 : les formats acceptés, avec pour chacun le type de média, l'extension et la taille maximale
    private const FORMATS = [
        'image/jpeg' => ['type' => 'photo', 'extension' => 'jpg', 'max' => 10 * 1024 * 1024],
        'image/png' => ['type' => 'photo', 'extension' => 'png', 'max' => 10 * 1024 * 1024],
        'image/webp' => ['type' => 'photo', 'extension' => 'webp', 'max' => 10 * 1024 * 1024],
        'video/mp4' => ['type' => 'video', 'extension' => 'mp4', 'max' => 200 * 1024 * 1024],
        'video/quicktime' => ['type' => 'video', 'extension' => 'mov', 'max' => 200 * 1024 * 1024],
    ];

    // Une miniature (fabriquée par le navigateur) pèse quelques dizaines de Ko : 1 Mo est largement suffisant
    private const MAX_MINIATURE = 1024 * 1024;

    // Pas plus de 20 fichiers par envoi
    private const MAX_FICHIERS = 20;

    // MED-04 : l'album (les médias publiés, du plus récent au plus ancien)
    public function index(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('voirAlbum', $evenement);
        $moi = $request->user();
        $estOrganisateur = $evenement->estOrganisePar($moi);

        $medias = $evenement->medias()
            ->where('statut', 'publie')
            ->with('auteur:id,prenom,nom,photo')
            ->withCount(['likes', 'commentaires' => fn ($requete) => $requete->where('statut', 'publie')])
            ->withExists(['likes as j_aime' => fn ($requete) => $requete->where('utilisateur_id', $moi->id)])
            ->latest()->latest('id')
            ->get();

        return response()->json([
            'peut_ajouter' => Gate::allows('ajouterMedias', $evenement),
            'medias' => $medias->map(fn ($media) => [
                'id' => $media->id,
                'type' => $media->type,
                'fichier' => $media->fichier,
                'miniature' => $media->miniature,
                'format' => $media->format,
                'taille' => $media->taille,
                'date' => $media->created_at->toIso8601String(),
                'auteur' => $media->auteur,
                'nb_likes' => $media->likes_count,
                'nb_commentaires' => $media->commentaires_count,
                'j_aime' => $media->j_aime,
                'est_a_moi' => $media->auteur_id === $moi->id,
                // MED-06 : l'auteur ou un organisateur peut supprimer
                'peut_supprimer' => $estOrganisateur || $media->auteur_id === $moi->id,
            ]),
        ]);
    }

    // Étape 1 : contrôler les fichiers annoncés et renvoyer les adresses d'envoi vers R2
    public function preparer(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('ajouterMedias', $evenement);
        $request->validate([
            'fichiers' => ['required', 'array', 'min:1', 'max:'.self::MAX_FICHIERS],
            'fichiers.*.nom' => ['required', 'string', 'max:255'],
            'fichiers.*.type' => ['required', 'string'],
            'fichiers.*.taille' => ['required', 'integer', 'min:1'],
            'fichiers.*.taille_miniature' => ['nullable', 'integer', 'min:1', 'max:'.self::MAX_MINIATURE],
        ], [
            'fichiers.max' => 'Pas plus de '.self::MAX_FICHIERS.' fichiers à la fois.',
        ]);

        $envois = [];
        foreach ($request->fichiers as $rang => $fichier) {
            $format = self::FORMATS[$fichier['type']] ?? null;

            // MED-03 : le format et la taille
            if ($format === null) {
                throw ValidationException::withMessages(["fichiers.$rang" => "« {$fichier['nom']} » n'est pas accepté : photos JPG, PNG ou WebP, vidéos MP4 ou MOV."]);
            }
            if ($fichier['taille'] > $format['max']) {
                $limite = $format['type'] === 'photo' ? '10 Mo' : '200 Mo';
                throw ValidationException::withMessages(["fichiers.$rang" => "« {$fichier['nom']} » est trop lourd ({$limite} au plus pour une {$format['type']})."]);
            }

            // Un nom unique et impossible à deviner, rangé dans le dossier de l'événement
            $nom = 'medias/'.$evenement->id.'/'.Str::uuid();
            $envoi = [
                'fichier' => $nom.'.'.$format['extension'],
                'url_envoi' => Fichiers::adresseEnvoi($nom.'.'.$format['extension'], $fichier['type'], $fichier['taille']),
                'miniature' => null,
                'url_miniature' => null,
            ];
            // La miniature d'une photo est fabriquée par le navigateur, en JPEG
            if ($format['type'] === 'photo' && ! empty($fichier['taille_miniature'])) {
                $envoi['miniature'] = $nom.'-mini.jpg';
                $envoi['url_miniature'] = Fichiers::adresseEnvoi($nom.'-mini.jpg', 'image/jpeg', $fichier['taille_miniature']);
            }
            $envois[] = $envoi;
        }

        return response()->json(['envois' => $envois]);
    }

    // Étape 3 : les fichiers sont dans R2 ; on vérifie, puis on enregistre les médias
    public function store(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('ajouterMedias', $evenement);
        $request->validate([
            'medias' => ['required', 'array', 'min:1', 'max:'.self::MAX_FICHIERS],
            'medias.*.fichier' => ['required', 'string', 'max:255'],
            'medias.*.miniature' => ['nullable', 'string', 'max:255'],
        ]);

        $dossier = 'medias/'.$evenement->id.'/';
        $extensions = collect(self::FORMATS)->keyBy('extension');

        $ajoutes = DB::transaction(function () use ($request, $evenement, $dossier, $extensions) {
            $ajoutes = 0;
            foreach ($request->medias as $donnees) {
                $chemin = $donnees['fichier'];
                $format = $extensions[pathinfo($chemin, PATHINFO_EXTENSION)] ?? null;

                // Le chemin doit être un de ceux qu'on a préparés pour CET événement, et le fichier doit être arrivé
                if (! str_starts_with($chemin, $dossier) || str_contains($chemin, '..') || $format === null || ! Fichiers::existe($chemin)) {
                    throw ValidationException::withMessages(['medias' => 'Un fichier n\'est pas arrivé jusqu\'au stockage. Réessayez.']);
                }
                // Déjà enregistré (le navigateur a confirmé deux fois) : on ne le compte pas une deuxième fois
                if (Media::where('fichier', Fichiers::adresse($chemin))->exists()) {
                    continue;
                }

                $miniature = $donnees['miniature'] ?? null;
                $miniatureValide = $format['type'] === 'photo' && $miniature !== null
                    && str_starts_with($miniature, $dossier) && Fichiers::existe($miniature);

                $media = new Media;
                $media->evenement_id = $evenement->id;
                $media->auteur_id = $request->user()->id;
                $media->type = $format['type'];
                $media->format = $format['extension'];
                $media->fichier = Fichiers::adresse($chemin);
                $media->miniature = $miniatureValide ? Fichiers::adresse($miniature) : null;
                $media->taille = Fichiers::taille($chemin);
                $media->save();
                $ajoutes++;
            }

            return $ajoutes;
        });

        return response()->json(['message' => $ajoutes === 1 ? '1 fichier ajouté à l\'album.' : "$ajoutes fichiers ajoutés à l'album."], 201);
    }

    // MED-05 : aimer ou ne plus aimer (le même bouton fait les deux)
    public function aimer(Request $request, Media $media): JsonResponse
    {
        $this->autoriserVue($media);
        $moi = $request->user();

        if ($media->likes()->where('utilisateur_id', $moi->id)->exists()) {
            $media->likes()->detach($moi->id);
        } else {
            $media->likes()->attach($moi->id);
        }

        return response()->json([
            'j_aime' => $media->likes()->where('utilisateur_id', $moi->id)->exists(),
            'nb_likes' => $media->likes()->count(),
        ]);
    }

    // MED-04 : une adresse qui fait télécharger le fichier d'origine
    public function telecharger(Media $media): JsonResponse
    {
        $this->autoriserVue($media);

        return response()->json([
            'adresse' => Fichiers::adresseTelechargement($media->fichier, 'lamma-'.$media->id.'.'.$media->format),
        ]);
    }

    // MED-04 : toutes les photos de l'album dans un seul fichier ZIP (les vidéos, trop lourdes, n'y sont pas)
    public function zip(Evenement $evenement): StreamedResponse
    {
        Gate::authorize('voirAlbum', $evenement);
        $photos = $evenement->medias()->where('statut', 'publie')->where('type', 'photo')->oldest()->get();
        abort_if($photos->isEmpty(), 404, 'Il n\'y a pas encore de photos dans cet album.');

        // Le ZIP est fabriqué au fur et à mesure qu'il part vers le navigateur : rien n'est gardé en mémoire
        return response()->streamDownload(function () use ($photos) {
            $zip = new ZipStream(
                sendHttpHeaders: false,                              // Laravel envoie déjà les en-têtes
                defaultCompressionMethod: CompressionMethod::STORE,  // une photo est déjà compressée
                defaultEnableZeroHeader: true,                       // permet de lire le fichier de R2 comme un flux
            );
            foreach ($photos as $rang => $photo) {
                $zip->addFileFromStream(
                    fileName: sprintf('photo-%03d.%s', $rang + 1, $photo->format),
                    stream: Fichiers::lire($photo->fichier),
                );
            }
            $zip->finish();
        }, 'photos-'.Str::slug($evenement->titre).'.zip', ['Content-Type' => 'application/zip']);
    }

    // MED-06 : l'auteur du média ou un organisateur le supprime (le fichier et sa miniature quittent R2)
    public function destroy(Request $request, Media $media): JsonResponse
    {
        $moi = $request->user();
        abort_unless($media->auteur_id === $moi->id || $media->evenement->estOrganisePar($moi), 403, 'Seuls l\'auteur et les organisateurs peuvent supprimer ce fichier.');

        $fichier = $media->fichier;
        $miniature = $media->miniature;
        $media->delete(); // ses « j'aime » et ses signalements partent avec (cascade)
        Fichiers::supprimer($fichier);
        Fichiers::supprimer($miniature);

        return response()->json(['message' => 'Fichier retiré de l\'album.']);
    }

    // Un média masqué (après un signalement) n'est plus accessible ; sinon, mêmes droits que l'album
    private function autoriserVue(Media $media): void
    {
        abort_if($media->statut !== 'publie', 404);
        Gate::authorize('voirAlbum', $media->evenement);
    }
}
