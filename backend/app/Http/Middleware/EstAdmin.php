<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/*
  ADM : seules les personnes avec le rôle « admin » passent (sinon 403).
  Utilisé sur toutes les routes /admin/... (routes/api.php).
*/
class EstAdmin
{
    public function handle(Request $request, Closure $suite): Response
    {
        abort_unless($request->user()?->estAdmin(), 403, 'Réservé à l\'équipe Lamma.');

        return $suite($request);
    }
}
