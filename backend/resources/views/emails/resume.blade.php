@extends('emails.layout')

{{-- NOT-02 : le résumé après l'événement, avec le lien vers l'album --}}
@section('contenu')
    @include('emails.partials.titre', ['texte' => 'Merci d\'être venu à « '.$evenement->titre.' »'])
    <p style="margin:0 0 16px;">Vous étiez {{ $nbPresents }} à vous retrouver.
        @if ($nbPhotos > 0)
            {{ $nbPhotos }} {{ $nbPhotos > 1 ? 'photos sont déjà' : 'photo est déjà' }} dans l'album.
        @else
            L'album attend encore ses premières photos.
        @endif
    </p>
    <p style="margin:0;">Ajoutez vos souvenirs pour que tout le monde les retrouve au même endroit.</p>
    @include('emails.partials.bouton', ['lien' => $lien, 'texte' => 'Ouvrir l\'album'])
@endsection

@section('raison')
    Vous recevez cet e-mail car vous avez participé à cet événement sur Lamma.
@endsection
