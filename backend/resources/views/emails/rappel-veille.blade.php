@extends('emails.layout')

{{-- NOT-02 : rappel la veille de l'événement --}}
@section('contenu')
    @include('emails.partials.titre', ['texte' => 'C\'est demain : '.$evenement->titre])
    <p style="margin:0 0 8px;"><strong>Quand :</strong> {{ $evenement->date_debut->locale('fr')->translatedFormat('l j F \à H:i') }}</p>
    <p style="margin:0 0 16px;"><strong>Où :</strong> {{ $evenement->lieu_nom }}@if ($evenement->lieu_adresse), {{ $evenement->lieu_adresse }}@endif</p>
    <p style="margin:0;">Pensez à regarder s'il vous reste une tâche à faire avant de partir.</p>
    @include('emails.partials.bouton', ['lien' => $lien, 'texte' => 'Voir l\'événement'])
@endsection

@section('raison')
    Vous recevez cet e-mail car vous avez dit que vous veniez.
@endsection
