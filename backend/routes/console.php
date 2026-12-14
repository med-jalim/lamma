<?php

use Illuminate\Support\Facades\Schedule;

/*
  Tâches planifiées. Sur le serveur, une seule commande tourne en continu :
  php artisan schedule:work (elle lance chaque tâche à son heure).
*/

// Statuts des événements (O5, O6, O8) toutes les 5 minutes
Schedule::command('evenements:statuts')->everyFiveMinutes();
