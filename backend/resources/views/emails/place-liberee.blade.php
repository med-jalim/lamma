@extends('emails.layout')

{{-- INV-07 : une place s'est libérée, l'invité passe de la liste d'attente à « confirmé » --}}
@section('contenu')
    @include('emails.partials.titre', ['texte' => 'Une place s\'est libérée pour vous !'])
    <p style="margin:0;">Vous étiez sur la liste d'attente de « {{ $evenement->titre }} ». Bonne nouvelle : votre venue est maintenant confirmée.</p>
    @include('emails.partials.evenement', ['evenement' => $evenement])
    <p style="margin:0;">Un empêchement ? Prévenez {{ $organisateur }} en changeant votre réponse.</p>
    @include('emails.partials.bouton', ['lien' => $lien, 'texte' => 'Voir mon invitation'])
@endsection

@section('raison')
    Vous recevez cet e-mail car vous étiez sur la liste d'attente de cet événement.
@endsection
