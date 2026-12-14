@extends('emails.layout')

{{-- EVT-04 : la date ou le lieu d'un événement a changé --}}
@section('contenu')
    @include('emails.partials.titre', ['texte' => 'Du changement pour « '.$evenement->titre.' »'])
    <p style="margin:0;">{{ $organisateur }} a modifié la date ou le lieu. Voici les nouvelles informations :</p>
    @include('emails.partials.evenement', ['evenement' => $evenement])
    <p style="margin:0;">Si ce changement ne vous convient plus, vous pouvez modifier votre réponse.</p>
    @include('emails.partials.bouton', ['lien' => $lien, 'texte' => 'Voir mon invitation'])
@endsection

@section('raison')
    Vous recevez cet e-mail car vous êtes invité à cet événement.
@endsection
