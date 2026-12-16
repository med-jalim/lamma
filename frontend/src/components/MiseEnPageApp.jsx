import { Link, NavLink } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Logo from './Logo'
import Seo from './Seo'
import Avatar from './Avatar'

/*
  Mise en page des pages internes (utilisateur connecté) :
  une barre en haut avec le logo, le menu et la déconnexion, puis le contenu.
*/
function MiseEnPageApp({ children }) {
  const { utilisateur, deconnexion } = useAuth()

  return (
    <div className="min-h-screen">
      {/* L'espace connecté n'a rien à faire dans Google */}
      <Seo titre="Mes événements" prive />
      <header className="sticky top-0 z-10 border-b border-encre/10 bg-menthe-pale/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link to="/evenements" aria-label="Lamma, mes événements">
            <Logo forme="horizontal" className="h-7" />
          </Link>

          <nav className="flex gap-1 text-sm font-medium">
            <NavLink
              to="/evenements"
              className={({ isActive }) => `rounded-lg px-3 py-2 ${isActive ? 'bg-encre text-creme' : 'hover:bg-encre/5'}`}
            >
              Événements
            </NavLink>
            {/* Le site public reste accessible : idées d'occasions, questions... */}
            <NavLink to="/occasions" className="rounded-lg px-3 py-2 hover:bg-encre/5">
              Idées
            </NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {/* La photo et le prénom mènent au profil */}
            <Link to="/profil" aria-label="Mon profil" className="flex items-center gap-2 rounded-lg p-1 pr-2 text-sm hover:bg-encre/5">
              <Avatar utilisateur={utilisateur} taille="size-8" />
              <span className="hidden text-encre/70 sm:inline">{utilisateur.prenom}</span>
            </Link>
            <button
              onClick={deconnexion}
              aria-label="Se déconnecter"
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-lg hover:bg-encre/5"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="apparaitre mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">{children}</main>
    </div>
  )
}

export default MiseEnPageApp
