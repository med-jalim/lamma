{{--
  Mise en page commune à tous les e-mails de LAMMA.
  Les styles sont écrits directement sur les balises (style="...") :
  la plupart des messageries (Gmail, Outlook) ignorent les fichiers CSS.
  Chaque e-mail remplit la section « contenu » et la section « raison ».
--}}
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Lamma</title>
    {{-- Sur téléphone, des marges plus petites : le message prend toute la largeur --}}
    <style>
        @media (max-width: 480px) {
            .page { padding: 16px 8px !important; }
            .carte { padding: 28px 20px !important; }
        }
    </style>
</head>
<body style="margin:0; padding:0; background:#EAF4EC; font-family:'Readex Pro', Arial, sans-serif; color:#1F2A1A;">
    {{-- La ligne grise affichée à côté du sujet dans la boîte de réception (invisible dans le message) --}}
    @hasSection('apercu')
        <div style="display:none; max-height:0; overflow:hidden;">@yield('apercu')</div>
    @endif
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EAF4EC;">
        <tr>
            <td class="page" align="center" style="padding:32px 16px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">

                    {{-- Logo --}}
                    <tr>
                        <td style="padding:0 8px 24px;">
                            <img src="{{ config('filesystems.disks.r2.url') }}/site/images/logo-email.png" width="140" alt="Lamma" style="display:block; border:0;">
                        </td>
                    </tr>

                    {{-- Carte du message --}}
                    <tr>
                        <td class="carte" style="background:#FBF7F0; border-radius:24px; padding:40px 32px; font-size:16px; line-height:1.6;">
                            @yield('contenu')
                        </td>
                    </tr>

                    {{-- Pied de page --}}
                    <tr>
                        <td style="padding:24px 8px; font-size:13px; line-height:1.5; color:#5B6656;">
                            @yield('raison')
                            {{-- NOT-03 : seulement dans les e-mails non essentiels (voir AvecDesinscription) --}}
                            @isset($desinscription)
                                <br><a href="{{ $desinscription }}" style="color:#5B6656;">Ne plus recevoir ce type d'e-mail</a>
                            @endisset
                            <br>Lamma · <span lang="ar">لمّة</span> — on se retrouve quand ?
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
