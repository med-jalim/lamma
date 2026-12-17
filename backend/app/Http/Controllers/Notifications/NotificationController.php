<?php

namespace App\Http\Controllers\Notifications;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/*
  NOT-01 : le centre de notifications, lues et non lues.
  Chacun ne voit et ne change que ses propres notifications.
*/
class NotificationController extends Controller
{
    // Les 50 dernières, de la plus récente à la plus ancienne
    public function index(Request $request): JsonResponse
    {
        $notifications = $request->user()->notificationsRecues()
            ->with('type:id,code')
            ->latest('id')
            ->limit(50)
            ->get();

        return response()->json([
            'non_lues' => $request->user()->notificationsRecues()->where('lue', false)->count(),
            'notifications' => $notifications->map(fn ($notification) => [
                'id' => $notification->id,
                'contenu' => $notification->contenu,
                'lue' => $notification->lue,
                'date' => $notification->created_at->toIso8601String(),
                'type' => $notification->type->code,  // la page en déduit l'onglet à ouvrir
                'evenement_id' => $notification->evenement_id,
            ]),
        ]);
    }

    // Seulement le nombre de non lues : la cloche du menu le demande régulièrement (réponse très légère)
    public function nombreNonLues(Request $request): JsonResponse
    {
        return response()->json(['non_lues' => $request->user()->notificationsRecues()->where('lue', false)->count()]);
    }

    public function lire(Request $request, Notification $notification): JsonResponse
    {
        abort_unless($notification->utilisateur_id === $request->user()->id, 404);
        $notification->lue = true;
        $notification->save();

        return response()->json(['message' => 'Notification lue.']);
    }

    public function toutLire(Request $request): JsonResponse
    {
        $request->user()->notificationsRecues()->where('lue', false)->update(['lue' => true]);

        return response()->json(['message' => 'Tout est marqué comme lu.']);
    }
}
