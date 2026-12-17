<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Commentaire;
use App\Models\Evenement;
use App\Models\Journal;
use App\Models\Media;
use App\Models\Signalement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/*
  ADM-02 (opération O19 du MCT) : traiter les signalements de médias, commentaires et événements.
  L'administrateur examine le contenu visé, puis choisit :
  - « masquer » (non conforme) : le contenu disparaît pour tout le monde ; un événement est annulé
  - « rejeter » (conforme) : le contenu reste
  Les autres signalements ouverts sur le même contenu sont fermés avec la même décision,
  et l'action est inscrite au journal (ADM-04).
*/
class SignalementController extends Controller
{
    // ?statut=ouvert (par défaut) ou ?statut=traite (déjà traités : masqués et rejetés)
    public function index(Request $request): JsonResponse
    {
        $ouverts = $request->input('statut', 'ouvert') === 'ouvert';

        $signalements = Signalement::with(['auteur:id,prenom,nom', 'moderateur:id,prenom', 'media.auteur:id,prenom,nom', 'commentaire.auteur:id,prenom,nom', 'evenement.organisateur:id,prenom,nom'])
            ->when($ouverts, fn ($requete) => $requete->where('statut', 'ouvert'), fn ($requete) => $requete->where('statut', '!=', 'ouvert'))
            ->latest('id')
            ->limit(100)
            ->get();

        return response()->json($signalements->map(fn ($signalement) => [
            'id' => $signalement->id,
            'motif' => $signalement->motif,
            'statut' => $signalement->statut,
            'decision' => $signalement->decision,
            'date' => $signalement->created_at->toIso8601String(),
            'date_traitement' => $signalement->date_traitement?->toIso8601String(),
            'signale_par' => $signalement->auteur,
            'moderateur' => $signalement->moderateur?->prenom,
            'cible' => $this->decrireCible($signalement),
        ]));
    }

    public function traiter(Request $request, Signalement $signalement): JsonResponse
    {
        abort_if($signalement->statut !== 'ouvert', 422, 'Ce signalement a déjà été traité.');
        $request->validate(['decision' => ['required', 'in:masquer,rejeter']]);
        $masquer = $request->decision === 'masquer';
        $cible = $signalement->cible();
        abort_if($cible === null, 422, 'Le contenu signalé n\'existe plus.');

        // 1. Appliquer la décision au contenu
        if ($masquer && $cible instanceof Evenement) {
            $cible->statut = 'annule';
            $cible->motif_annulation = 'Retiré par l\'équipe Lamma après un signalement.';
            $cible->save();
        } elseif ($masquer) {
            $cible->statut = 'masque'; // un média ou un commentaire
            $cible->save();
        }

        // 2. Fermer ce signalement et ceux qui visent le même contenu
        Signalement::where('statut', 'ouvert')
            ->where('media_id', $signalement->media_id)
            ->where('commentaire_id', $signalement->commentaire_id)
            ->where('evenement_id', $signalement->evenement_id)
            ->update([
                'statut' => $masquer ? 'traite' : 'rejete',
                'decision' => $masquer ? 'Contenu masqué' : 'Contenu conforme, laissé en ligne',
                'moderateur_id' => $request->user()->id,
                'date_traitement' => now(),
            ]);

        // 3. Le journal
        $description = $this->decrireCible($signalement);
        Journal::noter($request->user(), $masquer ? 'contenu_masque' : 'signalement_rejete', ucfirst($description['type']).' : '.$description['apercu']);

        return response()->json(['message' => $masquer ? 'Le contenu est masqué.' : 'Le signalement est rejeté : le contenu reste en ligne.']);
    }

    // Ce que l'administrateur doit voir pour décider : le type, un aperçu, qui l'a publié
    private function decrireCible(Signalement $signalement): array
    {
        $cible = $signalement->cible();

        return match (true) {
            $cible instanceof Media => [
                'type' => $cible->type === 'photo' ? 'photo' : 'vidéo',
                'apercu' => $cible->miniature ?? $cible->fichier,
                'image' => $cible->type === 'photo' ? ($cible->miniature ?? $cible->fichier) : null,
                'publie_par' => $cible->auteur,
                'statut' => $cible->statut,
                'evenement_id' => $cible->evenement_id,
            ],
            $cible instanceof Commentaire => [
                'type' => 'commentaire',
                'apercu' => Str::limit($cible->contenu, 300),
                'image' => null,
                'publie_par' => $cible->auteur,
                'statut' => $cible->statut,
                'evenement_id' => $cible->evenement_id,
            ],
            $cible instanceof Evenement => [
                'type' => 'événement',
                'apercu' => $cible->titre,
                'image' => null,
                'publie_par' => $cible->organisateur,
                'statut' => $cible->statut,
                'evenement_id' => $cible->id,
            ],
            default => ['type' => 'contenu supprimé', 'apercu' => '—', 'image' => null, 'publie_par' => null, 'statut' => null, 'evenement_id' => null],
        };
    }
}
