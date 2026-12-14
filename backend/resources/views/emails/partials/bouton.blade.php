{{-- Bouton orange. Paramètres : $lien et $texte --}}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0;">
    <tr>
        <td style="background:#F07A1E; border-radius:999px;">
            <a href="{{ $lien }}" style="display:inline-block; padding:14px 28px; color:#FFFFFF; font-weight:600; text-decoration:none;">{{ $texte }}</a>
        </td>
    </tr>
</table>
{{-- Si le bouton ne s'affiche pas, le lien reste copiable --}}
<p style="margin:0; font-size:13px; color:#5B6656;">Le bouton ne marche pas ? Copiez ce lien :<br>
    <a href="{{ $lien }}" style="color:#2F7D5B; word-break:break-all;">{{ $lien }}</a></p>
