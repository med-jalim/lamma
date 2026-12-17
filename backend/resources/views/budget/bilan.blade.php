{{--
  BUD-06 : le bilan du budget en PDF (fabriqué par dompdf à partir de ce HTML).
  dompdf comprend un CSS simple : des tableaux, des couleurs, pas de flexbox.
--}}
@php
    $argent = fn ($valeur) => number_format($valeur, 2, ',', ' ').' '.$resume['devise'];
    $nom = fn ($id) => $resume['noms'][$id] ?? '?';
@endphp
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <title>Budget · {{ $evenement->titre }}</title>
    <style>
        body { font-family: Helvetica, sans-serif; /* police intégrée au PDF : fichier léger, accents français compris */ font-size: 11px; color: #1F2A1C; }
        h1 { font-size: 22px; margin: 0; }
        h2 { font-size: 14px; margin: 22px 0 8px; color: #2F6B4F; }
        .sous-titre { color: #6B7468; margin-top: 4px; }
        .chiffres td { padding: 8px 14px 8px 0; }
        .chiffres strong { font-size: 16px; }
        table.liste { width: 100%; border-collapse: collapse; }
        table.liste th { text-align: left; background: #EAF3EC; padding: 6px; font-size: 10px; }
        table.liste td { padding: 6px; border-bottom: 1px solid #E3E6E0; }
        .montant { text-align: right; white-space: nowrap; }
        .positif { color: #2F6B4F; }
        .negatif { color: #B2382E; }
        .pied { margin-top: 30px; color: #6B7468; font-size: 9px; }
    </style>
</head>
<body>
    <h1>Budget · {{ $evenement->titre }}</h1>
    <p class="sous-titre">{{ $evenement->dateEnClair() }} · Bilan du {{ now()->locale('fr')->translatedFormat('j F Y') }}</p>

    <table class="chiffres">
        <tr>
            <td>Dépensé<br><strong>{{ $argent($resume['total']) }}</strong></td>
            <td>Prévu<br><strong>{{ $resume['budget_prevu'] !== null ? $argent($resume['budget_prevu']) : '—' }}</strong></td>
            <td>Dépenses<br><strong>{{ count($resume['depenses']) }}</strong></td>
        </tr>
    </table>

    <h2>Qui rembourse qui</h2>
    @forelse ($resume['reglements'] as $reglement)
        <p>{{ $nom($reglement['de']) }} rembourse <strong>{{ $argent($reglement['montant']) }}</strong> à {{ $nom($reglement['a']) }}</p>
    @empty
        <p>Tout le monde est à jour.</p>
    @endforelse

    <h2>Soldes</h2>
    <table class="liste">
        <tr><th>Personne</th><th class="montant">A payé</th><th class="montant">Sa part</th><th class="montant">Solde</th></tr>
        @foreach ($resume['soldes'] as $solde)
            <tr>
                <td>{{ $nom($solde['utilisateur_id']) }}</td>
                <td class="montant">{{ $argent($solde['paye']) }}</td>
                <td class="montant">{{ $argent($solde['part']) }}</td>
                <td class="montant {{ $solde['solde'] >= 0 ? 'positif' : 'negatif' }}">{{ $argent($solde['solde']) }}</td>
            </tr>
        @endforeach
    </table>

    <h2>Par catégorie</h2>
    <table class="liste">
        @foreach ($resume['par_categorie'] as $ligne)
            <tr><td>{{ $ligne['categorie']->libelle }}</td><td class="montant">{{ $argent($ligne['montant']) }}</td></tr>
        @endforeach
    </table>

    <h2>Toutes les dépenses</h2>
    <table class="liste">
        <tr><th>Date</th><th>Dépense</th><th>Catégorie</th><th>Payé par</th><th class="montant">Montant</th></tr>
        @foreach ($resume['depenses'] as $depense)
            <tr>
                <td>{{ \Carbon\Carbon::parse($depense['date_depense'])->format('d/m/Y') }}</td>
                <td>{{ $depense['libelle'] }}</td>
                <td>{{ $depense['categorie']->libelle }}</td>
                <td>{{ $nom($depense['payeur_id']) }}</td>
                <td class="montant">{{ $argent($depense['montant']) }}</td>
            </tr>
        @endforeach
    </table>

    <p class="pied">Fait avec Lamma · uselamma.com</p>
</body>
</html>
