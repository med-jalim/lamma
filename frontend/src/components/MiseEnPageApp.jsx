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
      <Seo titre="Mon espace" prive />
      <header className="sticky top-0 z-10 border-b border-encre/10 bg-menthe-pale/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
          <Link to="/tableau-de-bord" aria-label="Lamma, tableau de bord" className="shrink-0">
            {/* Sur téléphone, le symbole seul : il laisse la place au menu */}
            <Logo forme="symbole" className="h-8 sm:hidden" alt="" />
            <Logo forme="horizontal" className="hidden h-7 sm:block" alt="" />
          </Link>

          <nav className="flex gap-0.5 text-sm font-medium sm:gap-1">
            <NavLink
              to="/tableau-de-bord"
              className={({ isActive }) => `rounded-lg px-2.5 py-2 sm:px-3 ${isActive ? 'bg-encre text-creme' : 'hover:bg-encre/5'}`}
            >
              Accueil
            </NavLink>
            <NavLink
              to="/evenements"
              className={({ isActive }) => `rounded-lg px-2.5 py-2 sm:px-3 ${isActive ? 'bg-encre text-creme' : 'hover:bg-encre/5'}`}
            >
              Événements
            </NavLink>
            {/* Le site public reste accessible : idées d'occasions, questions...
                Caché sur téléphone, où la barre n'a pas la place pour 3 liens */}
            <NavLink to="/occasions" className="hidden rounded-lg px-3 py-2 hover:bg-encre/5 sm:block">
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
