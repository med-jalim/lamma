<?php

namespace App\Http\Controllers\Evenements;

use App\Http\Controllers\Controller;
use App\Models\Evenement;
use App\Models\Sondage;
use App\Models\Utilisateur;
use App\Support\Bilan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/*
  L'aperçu d'un événement : un petit résumé de chaque section (invités, tâches, sondages...), en une seule demande.
  Chaque section suit les mêmes droits que sa page complète : une section interdite vaut null.
  Les chiffres sont calculés à chaque demande, rien n'est enregistré.
*/
class ApercuController extends Controller
{
    public function __invoke(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('view', $evenement);
        $moi = $request->user();
        $publie = $evenement->statut !== 'brouillon'; // un brouillon n'a encore que des tâches

        return response()->json([
            'invites' => $evenement->estOrganisePar($moi) ? $this->invites($evenement) : null,
            'taches' => $this->taches($evenement, $moi),
            'sondages' => $publie ? $this->sondages($evenement, $moi) : null,
            'budget' => $publie && Gate::allows('participerAuBudget', $evenement) ? $this->budget($evenement, $moi) : null,
            'echanges' => $publie && Gate::allows('commenter', $evenement) ? $this->echanges($evenement) : null,
            'album' => $publie && Gate::allows('voirAlbum', $evenement)
                ? ['total' => $evenement->medias()->where('statut', 'publie')->count()]
                : null,
        ]);
    }

    // Le nombre de réponses de chaque sorte, et les premières personnes qui viennent
    private function invites(Evenement $evenement): array
    {
        $viennent = $evenement->invitations()->with('utilisateur:id,prenom,photo')
            ->where('statut', 'confirmee')->oldest('date_reponse')->limit(6)->get();
        $compteurs = $evenement->compteurs();

        return [
            'total' => array_sum($compteurs),
            'compteurs' => $compteurs,
            'viennent' => $viennent->map(fn ($invitation) => [
                'id' => $invitation->id,
                // Sans compte Lamma, on ne connaît que l'adresse e-mail
                'prenom' => $invitation->utilisateur->prenom ?? $invitation->email,
                'photo' => $invitation->utilisateur?->photo,
            ]),
        ];
    }

    // L'avancement, les tâches que personne n'a prises, et les quatre premières de la liste
    private function taches(Evenement $evenement, Utilisateur $moi): array
    {
        $taches = $evenement->taches()->with('responsable:id,prenom,photo')
            ->where('statut', '!=', 'annulee')
            ->orderByRaw('echeance is null')->orderBy('echeance')->orderBy('id')
            ->get();
        [$terminees, $restantes] = $taches->partition(fn ($tache) => $tache->statut === 'terminee');
        $libres = $restantes->filter(fn ($tache) => $tache->estLibre());
        $jeParticipe = $evenement->estOrganisePar($moi) || $evenement->aInvite($moi);

        return [
            'total' => $taches->count(),
            'terminees' => $terminees->count(),
            'libres' => $libres->pluck('titre')->values(),
            // Ce qui reste à faire d'abord, puis ce qui est terminé
            'premieres' => $restantes->concat($terminees)->take(4)->map(fn ($tache) => [
                'id' => $tache->id,
                'titre' => $tache->titre,
                'terminee' => $tache->statut === 'terminee',
                'responsable' => $tache->responsable,
                'peut_prendre' => $jeParticipe && $evenement->estModifiable() && $tache->estLibre() && $tache->statut !== 'terminee',
            ])->values(),
        ];
    }

    // Le nombre de sondages ouverts, et un sondage à montrer : d'abord un où je n'ai pas encore voté
    private function sondages(Evenement $evenement, Utilisateur $moi): array
    {
        $ouverts = $evenement->sondages()->with('options.votants:id')->latest('id')->get()
            ->filter(fn ($sondage) => $sondage->estOuvert());
        $sansMonVote = $ouverts->reject(fn ($sondage) => $this->aVote($sondage, $moi));
        $montre = $sansMonVote->first() ?? $ouverts->first();

        return [
            'ouverts' => $ouverts->count(),
            'sondage' => $montre ? [
                'question' => $montre->question,
                'type' => $montre->type,
                'nb_votants' => $montre->options->flatMap->votants->unique('id')->count(),
                'a_voter' => $sansMonVote->isNotEmpty() && $evenement->accepteDesReponses() && Gate::allows('voter', $evenement),
                'options' => $montre->options->map(fn ($option) => [
                    'id' => $option->id,
                    'libelle' => $option->libelle,
                    'votes' => $option->votants->count(),
                ]),
            ] : null,
        ];
    }

    private function aVote(Sondage $sondage, Utilisateur $moi): bool
    {
        return $sondage->options->contains(fn ($option) => $option->votants->contains('id', $moi->id));
    }

    // Le total dépensé et ma part (calculés par Bilan, comme dans la page Budget)
    private function budget(Evenement $evenement, Utilisateur $moi): array
    {
        $soldes = (new Bilan($evenement))->soldes();

        return [
            'devise' => $evenement->devise,
            'total' => (float) $evenement->depenses()->sum('montant'),
            'ma_part' => Bilan::enUnites($soldes[$moi->id]['part'] ?? 0),
        ];
    }

    // Le nombre de messages de la conversation (sans les commentaires des photos) et les deux derniers
    private function echanges(Evenement $evenement): array
    {
        $messages = $evenement->commentaires()->where('statut', 'publie')->whereNull('media_id')
            // Une réponse n'est pas visible si le message auquel elle répond a été masqué
            ->where(fn ($requete) => $requete->whereNull('parent_id')
                ->orWhereHas('parent', fn ($parent) => $parent->where('statut', 'publie')));

        return [
            'total' => $messages->count(),
            'derniers' => $messages->with('auteur:id,prenom,photo')->latest()->latest('id')->limit(2)->get()
                ->map(fn ($message) => [
                    'id' => $message->id,
                    'auteur' => $message->auteur,
                    'contenu' => $message->contenu,
                    'date' => $message->created_at->toIso8601String(),
                ]),
        ];
    }
}
