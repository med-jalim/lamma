@extends('emails.layout')

{{-- INV-06 : relance d'un invité qui n'a pas encore répondu --}}
@section('contenu')
    @include('emails.partials.titre', ['texte' => 'Vous venez ?'])
    <p style="margin:0;">{{ $organisateur }} attend encore votre réponse pour « {{ $evenement->titre }} ». Un clic suffit :</p>
    @include('emails.partials.evenement', ['evenement' => $evenement])
    @include('emails.partials.reponses', ['lien' => $lien])
@endsection

@section('raison')
    Vous recevez ce rappel car vous n'avez pas encore répondu à l'invitation de {{ $organisateur }}.
@endsection
