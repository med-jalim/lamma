{{--
  INV-02 : les trois réponses. Chaque bouton ouvre la page personnelle de l'invité avec ?reponse=... :
  la page enregistre la réponse tout de suite, et l'invité peut la changer sur place.
  Les boutons sont l'un sous l'autre, sur toute la largeur : faciles à toucher sur un téléphone.
  Paramètre : $lien
--}}
@foreach ([
    ['confirmee', 'Je viens', 'background:#F07A1E; border:2px solid #F07A1E;'],
    ['peut_etre', 'Peut-être', 'background:#FFFFFF; border:2px solid #1F2A1A;'],
    ['declinee', 'Je ne viens pas', 'background:#FFFFFF; border:2px solid #D5D0C4;'],
] as [$reponse, $libelle, $style])
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 10px;">
        <tr>
            <td align="center" style="{{ $style }} border-radius:14px;">
                <a href="{{ $lien }}?reponse={{ $reponse }}" style="display:block; padding:14px 16px; color:#1F2A1A; font-size:17px; font-weight:600; text-decoration:none;">{{ $libelle }}</a>
            </td>
        </tr>
    </table>
@endforeach
<p style="margin:16px 0 0; font-size:14px; color:#5B6656;">Un clic suffit, sans compte. Vous pourrez changer d'avis à tout moment.</p>
<p style="margin:12px 0 0; font-size:13px; color:#5B6656;">Les boutons ne marchent pas ? <a href="{{ $lien }}" style="color:#2F7D5B;">Ouvrir mon invitation</a></p>
