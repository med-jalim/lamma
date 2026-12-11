<?php

/*
  Messages d'erreur de validation en français.
  :attribute est remplacé par le nom du champ (voir « attributes » en bas).
  Les règles absentes de ce fichier gardent leur message anglais par défaut.
*/
return [
    'required' => 'Le champ :attribute est obligatoire.',
    'string' => 'Le champ :attribute doit être un texte.',
    'email' => 'Le champ :attribute doit être une adresse e-mail valide.',
    'unique' => 'Cette valeur de :attribute est déjà utilisée.',
    'confirmed' => 'La confirmation du champ :attribute ne correspond pas.',
    'boolean' => 'Le champ :attribute doit être vrai ou faux.',
    'integer' => 'Le champ :attribute doit être un nombre entier.',
    'date' => 'Le champ :attribute doit être une date valide.',
    'after' => 'Le champ :attribute doit être après :date.',
    'after_or_equal' => 'Le champ :attribute doit être après ou égal à :date.',
    'in' => 'La valeur du champ :attribute n\'est pas valide.',
    'exists' => 'La valeur du champ :attribute n\'existe pas.',
    'url' => 'Le champ :attribute doit être une adresse web valide.',
    'regex' => 'Le format du champ :attribute n\'est pas valide.',
    'min' => [
        'numeric' => 'Le champ :attribute doit être au moins :min.',
        'string' => 'Le champ :attribute doit contenir au moins :min caractères.',
    ],
    'max' => [
        'numeric' => 'Le champ :attribute ne doit pas dépasser :max.',
        'string' => 'Le champ :attribute ne doit pas dépasser :max caractères.',
    ],

    // Noms des champs tels qu'ils apparaissent dans les messages
    'attributes' => [
        'nom' => 'nom',
        'prenom' => 'prénom',
        'email' => 'e-mail',
        'password' => 'mot de passe',
        'se_souvenir' => 'se souvenir de moi',
    ],
];
