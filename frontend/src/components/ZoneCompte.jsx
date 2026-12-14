import { Outlet, useLocation } from 'react-router-dom'
import PanneauLamma from './PanneauLamma'

/*
  Cadre commun à toutes les pages de compte.
  Il reste affiché quand on passe de « Connexion » à « Inscription » :
  c'est ce qui permet d'animer le passage d'une page à l'autre.

  Sur grand écran, le panneau est à gauche pour la connexion
  et glisse à droite pour l'inscription (le formulaire passe de l'autre côté).
  Le glissement est une simple transition CSS (classe zone-compte dans index.css).
*/
function ZoneCompte() {
  const { pathname } = useLocation()
  const cote = pathname === '/inscription' ? 'droite' : 'gauche'

  return (
    <div className="zone-compte min-h-screen p-3" data-cote={cote}>
      <aside className="panneau hidden lg:sticky lg:top-3 lg:block lg:h-[calc(100vh-1.5rem)]">
        <PanneauLamma cote={cote} />
      </aside>

      <div className="formulaire">
        <Outlet />
      </div>
    </div>
  )
}

export default ZoneCompte
