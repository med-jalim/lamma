import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { animate, stagger } from 'animejs'
import { Menu, X } from 'lucide-react'
import Logo from '../Logo'
import { mouvementReduit } from '../../utils/mouvement'
import { useAuth } from '../../context/AuthContext'

// Le menu des pages publiques
const liens = [
  { vers: '/fonctionnalites', libelle: 'Fonctionnalités' },
  { vers: '/occasions', libelle: 'Idées d\'occasions' },
  { vers: '/comment-ca-marche', libelle: 'Comment ça marche' },
  { vers: '/a-propos', libelle: 'À propos' },
]

/*
  Mise en page commune aux pages publiques : la barre du haut (avec un menu sur téléphone),
  le contenu de la page (<Outlet />, voir App.jsx), puis le bas de page.
  À chaque changement de page, on remonte en haut et le contenu apparaît doucement.
*/
function MiseEnPagePublique() {
  const { pathname, hash } = useLocation()
  const { utilisateur } = useAuth() // la personne est-elle connectée ?
  const [menuOuvert, setMenuOuvert] = useState(false)
  const panneau = useRef(null)
  const contenu = useRef(null)

  // Nouvelle page : on remonte en haut (ou on va à l'ancre demandée), le contenu arrive
  useEffect(() => {
    if (hash) {
      document.querySelector(hash)?.scrollIntoView()
    } else {
      window.scrollTo(0, 0)
    }
    if (!mouvementReduit()) {
      animate(contenu.current, { opacity: [0, 1], y: [16, 0], duration: 450, ease: 'outQuad' })
    }
  }, [pathname, hash])

  // Menu du téléphone : les liens tombent l'un après l'autre ; Échap le ferme
  useEffect(() => {
    if (!menuOuvert) {
      return
    }
    if (!mouvementReduit()) {
      animate(panneau.current.querySelectorAll('a'), { opacity: [0, 1], y: [-10, 0], delay: stagger(45), duration: 300, ease: 'outQuad' })
    }
    const echap = (evenement) => evenement.key === 'Escape' && setMenuOuvert(false)
    document.addEventListener('keydown', echap)
    return () => document.removeEventListener('keydown', echap)
  }, [menuOuvert])

  const classeLien = ({ isActive }) =>
    `rounded-xl px-3 py-2 transition-colors ${isActive ? 'bg-encre text-creme' : 'hover:bg-encre/5'}`

  return (
    <div className="min-h-screen overflow-x-clip">
      {/* Lien d'évitement : au clavier, on saute directement au contenu */}
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-encre focus:px-4 focus:py-3 focus:text-creme">
        Aller au contenu
      </a>

      <header className="sticky top-0 z-40 border-b border-encre/5 bg-menthe-pale/85 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
          <Link to="/" aria-label="Lamma, accueil" className="shrink-0">
            <Logo forme="horizontal" className="h-8" />
          </Link>

          <nav aria-label="Menu principal" className="hidden items-center gap-1 text-sm font-medium lg:flex">
            {liens.map((lien) => <NavLink key={lien.vers} to={lien.vers} className={classeLien}>{lien.libelle}</NavLink>)}
          </nav>

          <div className="ml-auto flex items-center gap-2 text-sm font-medium">
            {utilisateur ? (
              // Connecté : un seul bouton, pour retourner à ses événements
              <Link to="/tableau-de-bord" className="whitespace-nowrap rounded-xl bg-orange px-4 py-2.5 text-encre transition-colors hover:bg-orange-fonce">
                Mon espace
              </Link>
            ) : (
              <>
                <Link to="/connexion" className="hidden whitespace-nowrap rounded-xl px-3 py-2.5 hover:bg-encre/5 sm:block">Se connecter</Link>
                <Link to="/inscription" className="whitespace-nowrap rounded-xl bg-orange px-4 py-2.5 text-encre transition-colors hover:bg-orange-fonce">
                  {/* Libellé court sur téléphone, pour que tout tienne sur une ligne */}
                  <span className="sm:hidden">S'inscrire</span>
                  <span className="hidden sm:inline">Créer un compte</span>
                </Link>
              </>
            )}
            <button type="button" onClick={() => setMenuOuvert(!menuOuvert)} aria-expanded={menuOuvert} aria-controls="menu-telephone"
              aria-label={menuOuvert ? 'Fermer le menu' : 'Ouvrir le menu'}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl hover:bg-encre/5 lg:hidden">
              {menuOuvert ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Menu du téléphone */}
        {menuOuvert && (
          <nav id="menu-telephone" ref={panneau} aria-label="Menu" className="border-t border-encre/5 px-4 pb-5 pt-2 lg:hidden">
            {[...liens, utilisateur ? { vers: '/tableau-de-bord', libelle: 'Mon espace' } : { vers: '/connexion', libelle: 'Se connecter' }].map((lien) => (
              <NavLink key={lien.vers} to={lien.vers} onClick={() => setMenuOuvert(false)}
                className={({ isActive }) => `block border-b border-encre/5 py-4 font-titre text-2xl ${isActive ? 'text-orange-fonce' : ''}`}>
                {lien.libelle}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main id="contenu" ref={contenu}><Outlet /></main>

      <PiedDePage />
    </div>
  )
}

// Le bas de page : les liens et le contact
function PiedDePage() {
  const colonnes = [
    { titre: 'Lamma', liens: [['/fonctionnalites', 'Fonctionnalités'], ['/comment-ca-marche', 'Comment ça marche'], ['/questions', 'Questions fréquentes']] },
    { titre: 'Inspiration', liens: [['/occasions', 'Toutes les occasions'], ['/occasions/ftour-ramadan', 'Un ftour de Ramadan'], ['/occasions/anniversaire', 'Un anniversaire']] },
    { titre: 'À propos', liens: [['/a-propos', 'Notre histoire'], ['/confidentialite', 'Confidentialité']] },
  ]

  return (
    <footer className="mt-28 bg-encre text-creme">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.3fr_2fr]">
        <div>
          <Logo forme="horizontal" className="h-8 brightness-0 invert" />
          <p className="mt-4 max-w-xs text-creme/70">Pour se retrouver entre proches, sans se perdre dans les messages.</p>
          <a href="mailto:info@uselamma.com" className="mt-6 inline-block font-titre text-2xl text-orange hover:underline">info@uselamma.com</a>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {colonnes.map((colonne) => (
            <div key={colonne.titre}>
              <p className="font-titre text-lg">{colonne.titre}</p>
              <ul className="mt-3 space-y-2 text-sm text-creme/70">
                {colonne.liens.map(([vers, libelle]) => <li key={vers}><Link to={vers} className="hover:text-creme hover:underline">{libelle}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-creme/10">
        <p className="mx-auto max-w-7xl px-4 py-6 text-sm text-creme/50 sm:px-6">© 2026 Lamma · Projet étudiant EMSI</p>
      </div>
    </footer>
  )
}

export default MiseEnPagePublique
