import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Logo from '../Logo'
import MiseEnPageApp from '../MiseEnPageApp'

/*
  Mise en page des pages ouvertes avec un lien secret (invitation personnelle, page publique d'un événement).
  - Connecté : le menu habituel de l'application, pour continuer vers ses événements.
  - Sans compte : une barre simple avec le logo (vers l'accueil) et « Se connecter ».
    Après la connexion, on revient sur la page (« retour », voir Connexion.jsx).
*/
function MiseEnPageInvitation({ children }) {
  const { utilisateur, chargement } = useAuth()
  const { pathname } = useLocation()

  if (utilisateur) {
    return <MiseEnPageApp><div className="mx-auto max-w-2xl">{children}</div></MiseEnPageApp>
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-encre/10 bg-menthe-pale/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-3 px-4">
          <Link to="/" aria-label="Lamma, accueil"><Logo forme="horizontal" className="h-7" alt="" /></Link>
          {!chargement && (
            <Link to="/connexion" state={{ retour: pathname }} className="flex h-11 items-center rounded-xl px-3 text-sm font-medium hover:bg-encre/5">
              Se connecter
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-3 py-4 sm:py-8">{children}</main>

      <p className="mx-auto max-w-2xl px-4 pb-8 text-center text-sm text-encre/70">
        Organisé avec Lamma. <Link to="/" className="font-medium text-menthe hover:underline">Organisez le vôtre, c'est gratuit</Link>
      </p>
    </div>
  )
}

export default MiseEnPageInvitation
