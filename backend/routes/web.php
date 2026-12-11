<?php

use Illuminate\Support\Facades\Route;

/*
  Le backend est uniquement une API : l'interface est l'application React (dossier frontend).
  Cette page d'accueil sert seulement à vérifier que le serveur fonctionne.
*/
Route::get('/', function () {
    return ['application' => 'Lamma API', 'statut' => 'ok'];
});
