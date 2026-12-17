import { Link, NavLink } from 'react-router-dom'
import { CalendarDays, House, LogOut, ShieldCheck, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Logo from './Logo'
import Seo from './Seo'
import Avatar from './Avatar'
import Cloche from './Cloche'

// Les pages principales de l'espace connecté (dans le menu du haut, ou dans la barre du bas sur téléphone)
const liens = [
  { vers: '/tableau-de-bord', libelle: 'Accueil', Icone: House },
  { vers: '/evenements', libelle: 'Événements', Icone: CalendarDays },
  { vers: '/groupes', libelle: 'Groupes', Icone: Users },
]

/*
  Mise en page des pages internes (utilisateur connecté) :
  une barre en haut avec le logo, le menu et la déconnexion, puis le contenu.
  Sur téléphone, le menu passe dans une barre d'onglets en bas de l'écran.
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

          {/* Ordinateur et tablette : le menu dans la barre du haut */}
          <nav aria-label="Menu" className="hidden gap-1 text-sm font-medium sm:flex">
            {liens.map(({ vers, libelle }) => (
              <NavLink key={vers} to={vers}
                className={({ isActive }) => `rounded-lg px-3 py-2 ${isActive ? 'bg-encre text-creme' : 'hover:bg-encre/5'}`}>
                {libelle}
              </NavLink>
            ))}
            {/* Le site public reste accessible : idées d'occasions, questions... */}
            <NavLink to="/occasions" className="rounded-lg px-3 py-2 hover:bg-encre/5">Idées</NavLink>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {/* ADM : l'entrée de l'administration, visible seulement pour les administrateurs */}
            {utilisateur.role === 'admin' && (
              <NavLink to="/admin" aria-label="Administration"
                className={({ isActive }) => `grid size-10 place-items-center rounded-lg ${isActive ? 'bg-encre text-creme' : 'hover:bg-encre/5'}`}>
                <ShieldCheck size={19} aria-hidden="true" />
              </NavLink>
            )}
            {/* NOT-01 : la cloche et le nombre de notifications non lues */}
            <Cloche />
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

      {/* pb-28 sur téléphone : le contenu ne passe pas sous la barre d'onglets du bas */}
      <main className="apparaitre mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:py-12">{children}</main>

      {/* Téléphone : le menu devient une barre d'onglets en bas de l'écran, à portée du pouce.
          pb-[env(safe-area-inset-bottom)] : on laisse la place à la barre de l'iPhone. */}
      <nav aria-label="Menu" className="fixed inset-x-0 bottom-0 z-10 border-t border-encre/10 bg-menthe-pale/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
        <div className="grid grid-cols-3">
          {liens.map(({ vers, libelle, Icone }) => (
            <NavLink key={vers} to={vers}
              className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2.5 text-xs font-medium ${isActive ? 'text-orange-fonce' : 'text-encre/60'}`}>
              <Icone size={22} />
              {libelle}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

export default MiseEnPageApp
