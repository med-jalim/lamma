{{-- Encadré qui résume un événement : titre, date et lieu. Paramètre : $evenement --}}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0; background:#FFFFFF; border:1px solid #E4E0D6; border-radius:16px;">
    <tr>
        <td style="padding:20px 24px;">
            <p style="margin:0 0 8px; font-size:20px; font-weight:700;">{{ $evenement->titre }}</p>
            <p style="margin:0; color:#3F4A3A;"><strong>Quand :</strong> {{ $evenement->dateEnClair() }}</p>
            <p style="margin:4px 0 0; color:#3F4A3A;"><strong>Où :</strong> {{ $evenement->lieu_nom ?? 'Lieu à définir' }}@if ($evenement->lieu_adresse), {{ $evenement->lieu_adresse }}@endif</p>
        </td>
    </tr>
</table>
