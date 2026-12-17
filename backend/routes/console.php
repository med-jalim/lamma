<?php

use Illuminate\Support\Facades\Schedule;

/*
  Tâches planifiées. Sur le serveur, une seule commande tourne en continu :
  php artisan schedule:work (elle lance chaque tâche à son heure).
*/

// Statuts des événements (O5, O6, O8) toutes les 5 minutes
Schedule::command('evenements:statuts')->everyFiveMinutes();

// Relances des invités sans réponse (INV-06), chaque matin à 10 h
Schedule::command('invitations:relances')->dailyAt('10:00');

// Rappels des tâches dont l'échéance approche (TAC-04), toutes les heures
Schedule::command('taches:rappels')->hourly();

// Rappel la veille de l'événement (NOT-02), chaque jour à 18 h
Schedule::command('evenements:rappels-veille')->dailyAt('18:00');
