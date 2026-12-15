@extends('emails.layout')

{{-- INV-02 : invitation à un événement --}}
@section('contenu')
    @include('emails.partials.titre', ['texte' => $organisateur.' vous invite !'])
    <p style="margin:0;">Vous êtes invité à « {{ $evenement->titre }} ». Dites-lui si vous venez :</p>
    @include('emails.partials.evenement', ['evenement' => $evenement])
    @include('emails.partials.reponses', ['lien' => $lien])
@endsection

@section('raison')
    Vous recevez cet e-mail car {{ $organisateur }} vous a invité sur Lamma.
@endsection
