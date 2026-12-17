<?php

namespace App\Http\Controllers\Echanges;

use App\Http\Controllers\Controller;
use App\Models\Commentaire;
use App\Models\Evenement;
use App\Models\Media;
use App\Models\Signalement;
use App\Notifications\MentionCommentaire;
use App\Support\Prevenir;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/*
  Échanges (COM-01 à COM-03) : les commentaires d'un événement, ou d'une photo de l'album (?media_id=12).
  Règles :
  - on répond seulement à un commentaire principal (un seul niveau de réponse), du même événement et
    de la même photo (règle C4)
  - un organisateur épingle une annonce : elle s'affiche en haut (COM-02)
  - les personnes citées avec @ sont prévenues par e-mail (COM-03)
  - l'auteur ou un organisateur supprime un commentaire ; tout le monde peut en signaler un
*/
class CommentaireController extends Controller
{
    public function index(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('commenter', $evenement);
        $media = $this->mediaDemande($request, $evenement);
        $moi = $request->user();
        $estOrganisateur = $evenement->estOrganisePar($moi);

        // Les commentaires principaux : les annonces épinglées d'abord, puis du plus récent au plus ancien
        $commentaires = $evenement->commentaires()
            ->where('media_id', $media?->id)
            ->whereNull('parent_id')
            ->where('statut', 'publie')
            ->with(['auteur:id,prenom,nom,photo', 'mentions:id,prenom,nom', 'reponses.auteur:id,prenom,nom,photo', 'reponses.mentions:id,prenom,nom'])
            ->orderByDesc('epingle')->latest()->latest('id')
            ->get();

        $enTexte = fn ($commentaire) => [
            'id' => $commentaire->id,
            'contenu' => $commentaire->contenu,
            'epingle' => $commentaire->epingle,
            'date' => $commentaire->created_at->toIso8601String(),
            'auteur' => $commentaire->auteur,
            'mentions' => $commentaire->mentions->map(fn ($personne) => ['id' => $personne->id, 'prenom' => $personne->prenom, 'nom' => $personne->nom]),
            'est_a_moi' => $commentaire->auteur_id === $moi->id,
            'peut_supprimer' => $estOrganisateur || $commentaire->auteur_id === $moi->id,
        ];

        return response()->json([
            'est_organisateur' => $estOrganisateur,
            'peut_ecrire' => $evenement->statut !== 'archive',
            'moi' => $moi->id,
            // Les personnes qu'on peut citer avec @ : organisateurs et invités qui ont un compte
            'personnes' => $evenement->participants()->reject(fn ($personne) => $personne->id === $moi->id)->values(),
            'commentaires' => $commentaires->map(fn ($commentaire) => [
                ...$enTexte($commentaire),
                'reponses' => $commentaire->reponses->map($enTexte),
            ]),
        ]);
    }

    public function store(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('commenter', $evenement);
        abort_if($evenement->statut === 'archive', 422, 'Cet événement est archivé : on ne peut plus y écrire.');
        $media = $this->mediaDemande($request, $evenement);

        $request->validate([
            'contenu' => ['required', 'string', 'max:2000'],
            'parent_id' => ['nullable', 'integer'],
            'mentions' => ['nullable', 'array', 'max:20'],
            'mentions.*' => ['integer'],
        ], [
            'contenu.required' => 'Écrivez votre message.',
            'contenu.max' => 'Le message est trop long (2 000 caractères au plus).',
        ]);

        // COM-01 et règle C4 : on répond à un commentaire principal du même événement et de la même photo
        $parent = null;
        if ($request->parent_id) {
            $parent = Commentaire::where('id', $request->parent_id)
                ->where('evenement_id', $evenement->id)
                ->where('media_id', $media?->id)
                ->whereNull('parent_id')
                ->first();
            if ($parent === null) {
                throw ValidationException::withMessages(['parent_id' => 'On ne peut répondre qu\'à un commentaire principal de cette conversation.']);
            }
        }

        // COM-03 : seules les personnes de l'événement peuvent être citées (et on ne se cite pas soi-même)
        $moi = $request->user();
        $mentionnes = $evenement->participants()
            ->whereIn('id', $request->mentions ?? [])
            ->reject(fn ($personne) => $personne->id === $moi->id);

        $commentaire = DB::transaction(function () use ($request, $evenement, $media, $parent, $moi, $mentionnes) {
            $commentaire = new Commentaire(['contenu' => trim($request->contenu)]);
            $commentaire->evenement_id = $evenement->id;
            $commentaire->auteur_id = $moi->id;
            $commentaire->media_id = $media?->id;
            $commentaire->parent_id = $parent?->id;
            $commentaire->save();
            $commentaire->mentions()->attach($mentionnes->pluck('id'));

            return $commentaire;
        });

        // COM-03 : chaque personne citée est prévenue (centre de notifications et/ou e-mail, selon ses choix)
        foreach ($mentionnes as $personne) {
            Prevenir::personne($personne, 'mention', $moi->prenom.' vous a cité dans « '.$evenement->titre.' ».',
                $evenement, new MentionCommentaire($commentaire, $moi));
        }

        return response()->json(['message' => $parent ? 'Réponse publiée.' : 'Message publié.'], 201);
    }

    // COM-02 : épingler ou détacher une annonce (organisateurs, commentaires principaux de l'événement)
    public function epingler(Request $request, Commentaire $commentaire): JsonResponse
    {
        abort_unless($commentaire->evenement->estOrganisePar($request->user()), 403, 'Seuls les organisateurs épinglent une annonce.');
        abort_if($commentaire->parent_id !== null || $commentaire->media_id !== null, 422, 'Seul un message principal de l\'événement peut être épinglé.');

        $commentaire->epingle = ! $commentaire->epingle;
        $commentaire->save();

        return response()->json(['message' => $commentaire->epingle ? 'Annonce épinglée en haut.' : 'Annonce détachée.']);
    }

    // L'auteur ou un organisateur supprime ; les réponses partent avec (cascade)
    public function destroy(Request $request, Commentaire $commentaire): JsonResponse
    {
        $moi = $request->user();
        abort_unless($commentaire->auteur_id === $moi->id || $commentaire->evenement->estOrganisePar($moi), 403, 'Seuls l\'auteur et les organisateurs peuvent supprimer ce message.');

        $commentaire->delete();

        return response()->json(['message' => 'Message supprimé.']);
    }

    // Signaler un commentaire (le même principe que pour une photo, MED-06 et ADM-02)
    public function signaler(Request $request, Commentaire $commentaire): JsonResponse
    {
        abort_if($commentaire->statut !== 'publie', 404);
        Gate::authorize('commenter', $commentaire->evenement);
        $moi = $request->user();

        $request->validate(
            ['motif' => ['required', 'string', 'min:3', 'max:500']],
            ['motif.required' => 'Dites en quelques mots ce qui ne va pas.', 'motif.min' => 'Dites en quelques mots ce qui ne va pas.']
        );
        abort_if($commentaire->auteur_id === $moi->id, 422, 'Vous ne pouvez pas signaler votre propre message : supprimez-le si besoin.');
        $dejaSignale = $commentaire->signalements()->where('auteur_id', $moi->id)->where('statut', 'ouvert')->exists();
        abort_if($dejaSignale, 422, 'Vous avez déjà signalé ce message. L\'équipe Lamma va l\'examiner.');

        $signalement = new Signalement(['motif' => $request->motif]);
        $signalement->auteur_id = $moi->id;
        $signalement->commentaire_id = $commentaire->id;
        $signalement->save();

        return response()->json(['message' => 'Merci. Le signalement a été transmis à l\'équipe Lamma.'], 201);
    }

    // La photo dont on parle (?media_id=12), qui doit appartenir à cet événement ; null = l'événement lui-même
    private function mediaDemande(Request $request, Evenement $evenement): ?Media
    {
        if (! $request->filled('media_id')) {
            return null;
        }

        return $evenement->medias()->where('statut', 'publie')->findOrFail($request->integer('media_id'));
    }
}
