{{--
  INV-02 : les trois réponses. Chaque bouton ouvre la page personnelle de l'invité
  avec la réponse déjà cochée (?reponse=...). L'invité confirme ensuite sur la page :
  ainsi, un antivirus qui « clique » sur les liens ne répond pas à sa place.
  Paramètre : $lien
--}}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px;">
    <tr>
        <td style="background:#F07A1E; border-radius:999px;">
            <a href="{{ $lien }}?reponse=confirmee" style="display:inline-block; padding:12px 22px; color:#FFFFFF; font-weight:600; text-decoration:none;">Je viens</a>
        </td>
        <td style="width:8px;"></td>
        <td style="border:2px solid #1F2A1A; border-radius:999px;">
            <a href="{{ $lien }}?reponse=peut_etre" style="display:inline-block; padding:10px 20px; color:#1F2A1A; font-weight:600; text-decoration:none;">Peut-être</a>
        </td>
        <td style="width:8px;"></td>
        <td style="border:2px solid #E4E0D6; border-radius:999px;">
            <a href="{{ $lien }}?reponse=declinee" style="display:inline-block; padding:10px 20px; color:#5B6656; font-weight:600; text-decoration:none;">Je ne viens pas</a>
        </td>
    </tr>
</table>
<p style="margin:16px 0 0; font-size:13px; color:#5B6656;">Pas besoin de compte. Les boutons ne marchent pas ? Ouvrez ce lien :<br>
    <a href="{{ $lien }}" style="color:#2F7D5B; word-break:break-all;">{{ $lien }}</a></p>
