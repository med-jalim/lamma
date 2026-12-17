<?php

namespace App\Http\Controllers;

use App\Http\Resources\EvenementResource;
use App\Models\Evenement;
use App\Models\Invitation;
use App\Models\Media;
use App\Models\Tache;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/*
  Tableau de bord : la première page après la connexion.
  - index      : prochains événements, invitations en attente, mes tâches, statistiques (DSH-01, DSH-03)
  - calendrier : mes événements entre deux dates, pour le calendrier du mois ou de la semaine (DSH-02)
*/
class TableauDeBordController extends Controller
{
    // Statuts d'un événement « encore à venir » (ni terminé, ni annulé, ni archivé)
    private const ACTIFS = ['brouillon', 'publie', 'en_cours'];

    public function index(Request $request): JsonResponse
    {
        $moi = $request->user();

        // 1. Mes 4 prochains événements (à partir d'aujourd'hui), le plus proche en premier
        $prochains = Evenement::de($moi)->with('categorie')
            ->whereIn('statut', self::ACTIFS)
            ->where('date_debut', '>=', now()->startOfDay())
            ->orderBy('date_debut')
            ->limit(4)
            ->get();

        // 2. Les invitations auxquelles je n'ai pas encore répondu (événements publiés seulement)
        $invitations = Invitation::with('evenement.organisateur')
            ->where(fn ($q) => $q->where('utilisateur_id', $moi->id)->orWhere('email', $moi->email))
            ->where('statut', 'sans_reponse')
            ->whereHas('evenement', fn ($q) => $q->whereIn('statut', ['publie', 'en_cours']))
            ->get()
            ->sortBy('evenement.date_debut')
            ->values()
            ->map(fn ($invitation) => [
                'jeton' => $invitation->jeton, // c'est MON invitation : je peux voir son lien
                'titre' => $invitation->evenement->titre,
                'date_debut' => $invitation->evenement->date_debut?->format('Y-m-d\TH:i'),
                'lieu_nom' => $invitation->evenement->lieu_nom,
                'organisateur' => $invitation->evenement->organisateur->prenom,
            ]);

        // 3. Les tâches dont je suis responsable, pas encore faites ; échéance la plus proche d'abord
        $taches = Tache::with('evenement:id,titre')
            ->where('responsable_id', $moi->id)
            ->whereIn('statut', ['a_faire', 'en_cours'])
            ->whereHas('evenement', fn ($q) => $q->whereIn('statut', self::ACTIFS))
            ->orderByRaw('echeance is null') // les tâches sans échéance à la fin
            ->orderBy('echeance')
            ->limit(6)
            ->get()
            ->map(fn ($tache) => [
                'id' => $tache->id,
                'titre' => $tache->titre,
                'priorite' => $tache->priorite,
                'echeance' => $tache->echeance?->format('Y-m-d\TH:i'),
                'evenement' => ['id' => $tache->evenement->id, 'titre' => $tache->evenement->titre],
            ]);

        // 4. Mes statistiques (DSH-03)
        $statistiques = [
            'evenements_organises' => Evenement::where('organisateur_id', $moi->id)->where('statut', '!=', 'brouillon')->count(),
            'participations' => Invitation::where(fn ($q) => $q->where('utilisateur_id', $moi->id)->orWhere('email', $moi->email))
                ->where('statut', 'confirmee')->count(),
            'taches_terminees' => Tache::where('responsable_id', $moi->id)->where('statut', 'terminee')->count(),
            'photos_partagees' => Media::where('auteur_id', $moi->id)->where('type', 'photo')->count(),
        ];

        return response()->json([
            'prochains' => EvenementResource::collection($prochains),
            'invitations' => $invitations,
            'taches' => $taches,
            'statistiques' => $statistiques,
        ]);
    }

    // DSH-02 : mes événements entre « debut » et « fin » (ex. ?debut=2027-01-01&fin=2027-01-31)
    public function calendrier(Request $request): JsonResponse
    {
        $request->validate([
            'debut' => ['required', 'date'],
            'fin' => ['required', 'date', 'after_or_equal:debut'],
        ]);

        $debut = Carbon::parse($request->debut)->startOfDay();
        // Au plus 6 semaines d'un coup (la grille d'un mois) : la requête reste légère
        $fin = Carbon::parse($request->fin)->endOfDay()->min($debut->copy()->addDays(42));

        $evenements = Evenement::de($request->user())->with('categorie')
            ->where('statut', '!=', 'archive')
            ->whereBetween('date_debut', [$debut, $fin])
            ->orderBy('date_debut')
            ->get()
            // Juste ce qu'il faut pour dessiner le calendrier
            ->map(fn ($evenement) => [
                'id' => $evenement->id,
                'titre' => $evenement->titre,
                'date_debut' => $evenement->date_debut->format('Y-m-d\TH:i'),
                'statut' => $evenement->statut,
                'icone' => $evenement->categorie?->icone,
                'organise' => $evenement->estOrganisePar($request->user()),
            ]);

        return response()->json($evenements);
    }
}
