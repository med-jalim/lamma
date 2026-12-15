import logoHorizontal from '../assets/lamma-horizontal-couleur.svg'
import logoSymbole from '../assets/lamma-symbole-couleur.svg'
import logoVertical from '../assets/lamma-vertical-couleur.svg'

// Les trois formes du logo
const fichiers = {
  horizontal: logoHorizontal,
  symbole: logoSymbole,
  vertical: logoVertical,
}

/*
  Affiche le logo LAMMA.
  Exemple : <Logo forme="horizontal" className="h-10" />
  La hauteur se règle avec une classe Tailwind (h-8, h-10...), la largeur suit.
*/
// alt="" pour un logo purement décoratif (les lecteurs d'écran l'ignorent alors)
function Logo({ forme = 'horizontal', className = 'h-10', alt = 'Lamma' }) {
  return <img src={fichiers[forme]} alt={alt} className={className} />
}

export default Logo
