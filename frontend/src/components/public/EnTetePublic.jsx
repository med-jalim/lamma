import { Link } from 'react-router-dom'
import Logo from '../Logo'

// La barre du haut des pages publiques (accueil, confidentialité, page introuvable)
function EnTetePublic() {
  return (
    <header className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
      <Link to="/" aria-label="Lamma, accueil">
        <Logo forme="horizontal" className="h-8" />
      </Link>
      <nav className="flex items-center gap-1 text-sm font-medium sm:gap-2">
        {/* Sur téléphone, des libellés plus courts pour tenir sur une ligne */}
        <Link to="/connexion" className="whitespace-nowrap rounded-xl px-3 py-2.5 hover:bg-encre/5">
          <span className="sm:hidden">Connexion</span><span className="hidden sm:inline">Se connecter</span>
        </Link>
        <Link to="/inscription" className="whitespace-nowrap rounded-xl bg-encre px-4 py-2.5 text-creme hover:bg-encre/90">
          <span className="sm:hidden">S'inscrire</span><span className="hidden sm:inline">Créer un compte</span>
        </Link>
      </nav>
    </header>
  )
}

export default EnTetePublic
