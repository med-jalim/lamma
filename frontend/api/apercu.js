/*
  Aperçu d'un lien d'événement partagé (/e/:jeton) sur WhatsApp, Facebook, X...
  Ces applications lisent la page SANS exécuter React : elles ne verraient que « Lamma ».
  Cette petite fonction Vercel prépare donc la page avant de l'envoyer :
    1. elle récupère index.html (la page normale du site) ;
    2. elle demande l'événement à notre API ;
    3. elle remplace le titre, la description et l'adresse dans les balises <meta>.
  React s'affiche ensuite normalement dans le navigateur.
*/

const API = process.env.API_URL ?? 'https://api.uselamma.com'

// Protège le texte avant de le mettre dans le HTML (un titre comme  "<script>  ne doit rien casser)
function echapper(texte) {
  return String(texte)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

// Change la valeur content="..." d'une balise <meta> (repérée par son property= ou name=)
function changerMeta(html, nom, valeur) {
  const balise = new RegExp(`(<meta (?:property|name)="${nom}" content=")[^"]*(")`)
  return html.replace(balise, `$1${echapper(valeur)}$2`)
}

// « 2026-12-27T13:00 » devient « vendredi 27 décembre à 13:00 » (l'heure est déjà l'heure locale)
function dateLisible(texte) {
  const date = new Date(`${texte}:00Z`)
  const jour = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
  const heure = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })
  return `${jour} à ${heure}`
}

export default async function handler(requete, reponse) {
  const jeton = String(requete.query.jeton ?? '')
  const origine = `${requete.headers['x-forwarded-proto'] ?? 'https'}://${requete.headers.host}`
  let html = await fetch(`${origine}/index.html`).then((r) => r.text())

  try {
    const resultat = await fetch(`${API}/public/evenements/${encodeURIComponent(jeton)}`, { headers: { Accept: 'application/json' } })
    if (resultat.ok) {
      const evenement = await resultat.json()
      const titre = `${evenement.titre} · Lamma`
      const description = [`${evenement.organisateur} vous invite`, dateLisible(evenement.date_debut), evenement.lieu_nom]
        .filter(Boolean)
        .join(' · ')

      html = html.replace(/<title>[^<]*<\/title>/, `<title>${echapper(titre)}</title>`)
      for (const nom of ['og:title', 'twitter:title']) html = changerMeta(html, nom, titre)
      for (const nom of ['description', 'og:description', 'twitter:description']) html = changerMeta(html, nom, description)
      html = changerMeta(html, 'og:url', `https://uselamma.com/e/${jeton}`)
    }
  } catch {
    // API injoignable : on envoie la page normale, l'aperçu sera simplement « Lamma »
  }

  // Un lien d'événement est privé : pas dans Google
  html = changerMeta(html, 'robots', 'noindex, nofollow')

  reponse.setHeader('Content-Type', 'text/html; charset=utf-8')
  reponse.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300') // Vercel garde la page 5 minutes
  reponse.status(200).send(html)
}
