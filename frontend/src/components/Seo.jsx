import { useEffect } from 'react'

const SITE = 'https://uselamma.com'

// Trouve une balise <meta> ou <link> du <head> (créée dans index.html) et change un de ses attributs
function changer(selecteur, attribut, valeur) {
  document.head.querySelector(selecteur)?.setAttribute(attribut, valeur)
}

/*
  Le référencement (SEO) d'une page : son titre, sa description, son adresse officielle (canonical)
  et l'aperçu quand on partage le lien. Les balises existent déjà dans index.html ;
  ce composant change seulement leur contenu, il n'affiche rien.

  - titre : le titre de l'onglet et de Google (« Lamma » est ajouté à la fin)
  - description : le texte sous le titre dans Google (150 caractères environ)
  - chemin : l'adresse de la page, ex. '/inscription'
  - prive : vrai pour les pages que Google ne doit pas montrer (espace connecté, liens secrets)

  Exemple : <Seo titre="Créer un compte" description="..." chemin="/inscription" />
*/
function Seo({ titre, description, chemin = '/', prive = false }) {
  useEffect(() => {
    const titreComplet = titre ? `${titre} · Lamma` : 'Lamma · Organisez vos rencontres entre proches'
    document.title = titreComplet
    changer('meta[property="og:title"]', 'content', titreComplet)
    changer('meta[name="twitter:title"]', 'content', titreComplet)

    if (description) {
      changer('meta[name="description"]', 'content', description)
      changer('meta[property="og:description"]', 'content', description)
      changer('meta[name="twitter:description"]', 'content', description)
    }

    changer('link[rel="canonical"]', 'href', SITE + chemin)
    changer('meta[property="og:url"]', 'content', SITE + chemin)
    // noindex : Google ne garde pas la page dans ses résultats
    changer('meta[name="robots"]', 'content', prive ? 'noindex, nofollow' : 'index, follow')
  }, [titre, description, chemin, prive])

  return null
}

export default Seo
