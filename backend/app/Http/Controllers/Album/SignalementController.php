<?php

namespace App\Http\Controllers\Album;

use App\Http\Controllers\Controller;
use App\Models\Evenement;
use App\Models\Media;
use App\Models\Signalement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/*
  MED-06 : signaler un média (opération O18 : enregistrer le motif, ajouter à la file de modération).
  Le signalement est ensuite traité par un administrateur (module ADM).
*/
class SignalementController extends Controller
{
    public function media(Request $request, Media $media): JsonResponse
    {
        abort_if($media->statut !== 'publie', 404);
        Gate::authorize('voirAlbum', $media->evenement);
        $moi = $request->user();

        $request->validate(
            ['motif' => ['required', 'string', 'min:3', 'max:500']],
            ['motif.required' => 'Dites en quelques mots ce qui ne va pas.', 'motif.min' => 'Dites en quelques mots ce qui ne va pas.']
        );

        abort_if($media->auteur_id === $moi->id, 422, 'Vous ne pouvez pas signaler votre propre fichier : supprimez-le si besoin.');
        $dejaSignale = $media->signalements()->where('auteur_id', $moi->id)->where('statut', 'ouvert')->exists();
        abort_if($dejaSignale, 422, 'Vous avez déjà signalé ce fichier. L\'équipe Lamma va l\'examiner.');

        $signalement = new Signalement(['motif' => $request->motif]);
        $signalement->auteur_id = $moi->id;
        $signalement->media_id = $media->id;
        $signalement->save();

        return response()->json(['message' => 'Merci. Le signalement a été transmis à l\'équipe Lamma.'], 201);
    }

    // ADM-02 : signaler un événement (un invité qui le trouve inapproprié ; pas l'organisateur lui-même)
    public function evenement(Request $request, Evenement $evenement): JsonResponse
    {
        Gate::authorize('view', $evenement); // toute personne qui voit l'événement
        $moi = $request->user();

        $request->validate(
            ['motif' => ['required', 'string', 'min:3', 'max:500']],
            ['motif.required' => 'Dites en quelques mots ce qui ne va pas.', 'motif.min' => 'Dites en quelques mots ce qui ne va pas.']
        );

        abort_if($evenement->estOrganisePar($moi), 422, 'Vous organisez cet événement : vous pouvez le modifier ou l\'annuler.');
        $dejaSignale = Signalement::where('evenement_id', $evenement->id)->where('auteur_id', $moi->id)->where('statut', 'ouvert')->exists();
        abort_if($dejaSignale, 422, 'Vous avez déjà signalé cet événement. L\'équipe Lamma va l\'examiner.');

        $signalement = new Signalement(['motif' => $request->motif]);
        $signalement->auteur_id = $moi->id;
        $signalement->evenement_id = $evenement->id;
        $signalement->save();

        return response()->json(['message' => 'Merci. Le signalement a été transmis à l\'équipe Lamma.'], 201);
    }
}
