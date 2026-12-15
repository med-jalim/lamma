@extends('emails.layout')

{{-- TAC-04 : rappel d'une tâche dont l'échéance approche --}}
@section('contenu')
    @include('emails.partials.titre', ['texte' => 'Bonjour '.$prenom.', c\'est pour bientôt !'])
    <p style="margin:0;">Vous vous occupez de « <strong>{{ $tache->titre }}</strong> » pour {{ $evenement->titre }}.</p>
    <p style="margin:8px 0 0;">À faire avant le <strong>{{ $tache->echeance->locale('fr')->translatedFormat('l j F \à H\hi') }}</strong>.</p>
    @include('emails.partials.bouton', ['lien' => $lien, 'texte' => 'Voir mes tâches'])
@endsection

@section('raison')
    Vous recevez ce rappel car cette tâche vous est confiée sur Lamma.
@endsection
