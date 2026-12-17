<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        // Pas de préfixe « /api » : l'API a son propre domaine (api.uselamma.com)
        apiPrefix: '',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Railway place l'application derrière un proxy HTTPS :
        // on lui fait confiance pour que les liens signés restent valides.
        $middleware->trustProxies(at: '*');

        // ADM : « ->middleware('admin') » sur une route la réserve aux administrateurs
        $middleware->alias(['admin' => \App\Http\Middleware\EstAdmin::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Le backend est uniquement une API : les erreurs sont toujours renvoyées en JSON
        $exceptions->shouldRenderJsonWhen(fn (Request $request) => true);
    })->create();
