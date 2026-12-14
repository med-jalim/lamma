@extends('emails.layout')

{{-- AUT-04 : mot de passe oublié --}}
@section('contenu')
    @include('emails.partials.titre', ['texte' => 'Un nouveau mot de passe ?'])
    <p style="margin:0;">Bonjour {{ $prenom }}, vous avez demandé à changer le mot de passe de votre compte Lamma.</p>
    @include('emails.partials.bouton', ['lien' => $lien, 'texte' => 'Choisir un nouveau mot de passe'])
    <p style="margin:16px 0 0; font-size:14px; color:#5B6656;">Ce lien est valable 60 minutes.</p>
@endsection

@section('raison')
    Vous n'avez rien demandé ? Ignorez cet e-mail : votre mot de passe actuel reste valable.
@endsection
