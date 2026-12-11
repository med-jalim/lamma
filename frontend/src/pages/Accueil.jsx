import { LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Logo from '../components/Logo'

// Page provisoire après la connexion : elle deviendra le tableau de bord (vague 2)
function Accueil() {
  const { utilisateur, deconnexion } = useAuth()

  return (
    <div className="min-h-screen p-6 sm:p-10">
      <header className="flex items-center justify-between">
        <Logo forme="horizontal" className="h-8" />
        <button
          onClick={deconnexion}
          className="flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium hover:bg-encre/5"
        >
          <LogOut size={18} /> Se déconnecter
        </button>
      </header>

      <main className="apparaitre mt-24 max-w-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-menthe">Tableau de bord</p>
        <h1 className="mt-3 font-titre text-5xl">Bonjour {utilisateur.prenom} !</h1>
        <p className="mt-4 text-encre/70">Vos événements apparaîtront bientôt ici.</p>
      </main>
    </div>
  )
}

export default Accueil
