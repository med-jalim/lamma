<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>Désinscription · Lamma</title>
</head>
{{-- NOT-03 : la page affichée après un clic sur « Ne plus recevoir ce type d'e-mail » --}}
<body style="margin:0; min-height:100vh; display:grid; place-items:center; background:#EAF4EC; color:#1F2A1A; font-family:system-ui, sans-serif;">
    <main style="max-width:420px; margin:24px; padding:32px; background:#FBF7F0; border-radius:24px; text-align:center;">
        <p style="margin:0; font-size:28px; font-weight:700; color:#F07A1E;">Lamma</p>
        <h1 style="margin:16px 0 8px; font-size:20px;">C'est noté</h1>
        <p style="margin:0; line-height:1.6;">Vous ne recevrez plus d'e-mail pour : <strong>{{ $libelle }}</strong>.</p>
        <p style="margin:16px 0 0; line-height:1.6; color:#5B6656;">Vous le verrez toujours dans vos notifications sur Lamma.</p>
        <a href="{{ $lienPreferences }}" style="display:inline-block; margin-top:24px; padding:12px 20px; background:#F07A1E; color:#1F2A1A; border-radius:12px; font-weight:600; text-decoration:none;">Gérer mes préférences</a>
    </main>
</body>
</html>
