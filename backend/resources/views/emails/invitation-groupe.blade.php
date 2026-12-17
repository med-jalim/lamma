@extends('emails.layout')

{{-- GRP-02 : invitation à rejoindre un groupe de proches --}}
@section('contenu')
    @include('emails.partials.titre', ['texte' => $auteur.' vous ajoute au groupe « '.$groupe->nom.' »'])
    <p style="margin:0 0 16px;">Sur Lamma, ce groupe sert à inviter tout le monde d'un coup aux prochains repas, fêtes et sorties.</p>
    @if ($groupe->description)
        <p style="margin:0 0 16px; color:#3F4A3A; font-style:italic;">« {{ $groupe->description }} »</p>
    @endif
    <p style="margin:0;">Créez votre compte (c'est gratuit), puis ouvrez ce lien pour rejoindre le groupe.</p>
    @include('emails.partials.bouton', ['lien' => $lien, 'texte' => 'Rejoindre le groupe'])
@endsection

@section('raison')
    Vous recevez cet e-mail car {{ $auteur }} a saisi votre adresse sur Lamma.
@endsection
