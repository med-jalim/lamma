@extends('emails.layout')

{{-- EVT-05 / O7 : l'événement est annulé, avec le motif donné par l'organisateur --}}
@section('contenu')
    @include('emails.partials.titre', ['texte' => '« '.$evenement->titre.' » est annulé'])
    <p style="margin:0;">{{ $organisateur }} a dû annuler cet événement. Voici son message :</p>
    <p style="margin:20px 0; padding:16px 20px; background:#FFFFFF; border-left:4px solid #F07A1E; border-radius:8px; font-style:italic;">
        « {{ $evenement->motif_annulation }} »
    </p>
    <p style="margin:0;">Pas besoin de répondre : votre invitation est simplement fermée.</p>
@endsection

@section('raison')
    Vous recevez cet e-mail car vous étiez invité à cet événement.
@endsection
