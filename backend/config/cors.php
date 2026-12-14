<?php

/*
  CORS : autorise l'application React (autre domaine) à appeler l'API.
  L'API n'a pas de préfixe « /api », donc la règle s'applique à toutes les adresses.
  À faire plus tard : limiter allowed_origins à FRONTEND_URL.
*/
return [
    'paths' => ['*'],
    'allowed_methods' => ['*'],
    'allowed_origins' => ['*'],
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
