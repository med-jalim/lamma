@extends('emails.layout')

{{-- COM-03 : quelqu'un vous a cité avec @ dans un commentaire --}}
@section('contenu')
    @include('emails.partials.titre', ['texte' => $auteur.' vous a cité dans « '.$evenement.' »'])
    <p style="margin:0 0 16px; padding:14px 16px; background:#EAF3EC; border-radius:12px; color:#1F2A1C;">{{ $extrait }}</p>
    <p style="margin:0;">Répondez directement sur Lamma, là où se trouve toute la conversation.</p>
    @include('emails.partials.bouton', ['lien' => $lien, 'texte' => 'Voir le message'])
@endsection

@section('raison')
    Vous recevez cet e-mail car {{ $auteur }} vous a cité dans un message sur Lamma.
@endsection
