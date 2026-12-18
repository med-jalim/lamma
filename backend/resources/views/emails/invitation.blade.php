@extends('emails.layout')

{{-- INV-02 : invitation à un événement --}}
@section('apercu')
    {{ $evenement->dateEnClair() }} · {{ $evenement->lieu_nom ?? 'Lieu à définir' }}. Répondez en un clic.
@endsection

@section('contenu')
    {{-- EVT-01 : l'image de couverture, si l'organisateur en a choisi une --}}
    @if ($evenement->couverture)
        <img src="{{ $evenement->couverture }}" width="496" alt="" style="display:block; width:100%; height:auto; margin:0 0 24px; border:0; border-radius:16px;">
    @endif
    @include('emails.partials.titre', ['texte' => $organisateur.' vous invite !'])
    @include('emails.partials.evenement', ['evenement' => $evenement])
    <p style="margin:0 0 14px; font-weight:600;">Vous venez ?</p>
    @include('emails.partials.reponses', ['lien' => $lien])
@endsection

@section('raison')
    Vous recevez cet e-mail car {{ $organisateur }} vous a invité sur Lamma.
@endsection
