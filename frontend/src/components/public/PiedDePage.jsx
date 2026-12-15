import { Link } from 'react-router-dom'
import Logo from '../Logo'

// Le bas des pages publiques
function PiedDePage() {
  return (
    <footer className="mx-auto mt-24 max-w-6xl border-t border-encre/10 px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Logo forme="horizontal" className="h-7" />
          <p className="mt-3 max-w-xs text-sm text-encre/60">Pour se retrouver entre proches, sans se perdre dans les messages.</p>
        </div>
        <nav aria-label="Liens du bas de page" className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm">
          <Link to="/inscription" className="hover:underline">Créer un compte</Link>
          <Link to="/connexion" className="hover:underline">Se connecter</Link>
          <a href="/#questions" className="hover:underline">Questions fréquentes</a>
          <Link to="/confidentialite" className="hover:underline">Confidentialité</Link>
        </nav>
      </div>
      <p className="mt-10 font-mono text-xs text-encre/50">© 2026 Lamma · Projet étudiant EMSI</p>
    </footer>
  )
}

export default PiedDePage
