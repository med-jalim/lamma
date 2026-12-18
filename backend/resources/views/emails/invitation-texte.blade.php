{{--
  La version en texte simple de l'invitation et de la relance, envoyée avec la version HTML.
  Un e-mail sans version texte ressemble à un envoi publicitaire.
  {!! !!} est sans danger ici : c'est du texte, aucune balise n'est interprétée.
--}}
Bonjour,

{!! $relance ? $organisateur.' attend encore votre réponse pour « '.$evenement->titre.' ».' : $organisateur.' vous invite à « '.$evenement->titre.' ».' !!}

Quand : {!! $evenement->dateEnClair() !!}
Où : {!! collect([$evenement->lieu_nom ?? 'Lieu à définir', $evenement->lieu_adresse])->filter()->join(', ') !!}

Est-ce que vous venez ? Répondez ici, sans créer de compte :
{!! $lien !!}

@isset($desinscription)
Ne plus recevoir ce type d'e-mail : {!! $desinscription !!}
@endisset
