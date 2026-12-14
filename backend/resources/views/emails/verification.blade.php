@extends('emails.layout')

{{-- AUT-02 : vérifier l'adresse après l'inscription --}}
@section('contenu')
    @include('emails.partials.titre', ['texte' => 'Bienvenue, '.$prenom.' !'])
    <p style="margin:0;">Votre compte Lamma est presque prêt. Il ne reste qu'à confirmer que cette adresse est bien la vôtre.</p>
    @include('emails.partials.bouton', ['lien' => $lien, 'texte' => 'Activer mon compte'])
    <p style="margin:16px 0 0; font-size:14px; color:#5B6656;">Ce lien est valable 24 heures.</p>
@endsection

@section('raison')
    Vous recevez cet e-mail car un compte Lamma a été créé avec cette adresse. Ce n'est pas vous ? Ignorez simplement ce message.
@endsection
