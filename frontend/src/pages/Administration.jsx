import { Navigate, useSearchParams } from 'react-router-dom'
import { Flag, LayoutDashboard, ScrollText, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import MiseEnPageApp from '../components/MiseEnPageApp'
import Statistiques from '../components/admin/Statistiques'
import Comptes from '../components/admin/Comptes'
import Signalements from '../components/admin/Signalements'
import Journal from '../components/admin/Journal'

const ONGLETS = [
  { cle: 'apercu', libelle: 'Vue d\'ensemble', Icone: LayoutDashboard },
  { cle: 'comptes', libelle: 'Comptes', Icone: Users },
  { cle: 'signalements', libelle: 'Signalements', Icone: Flag },
  { cle: 'journal', libelle: 'Journal', Icone: ScrollText },
]

/*
  ADM : l'espace administration, réservé au rôle « admin ».
  Quatre onglets (ADM-03, ADM-01, ADM-02, ADM-04) ; l'onglet ouvert est gardé dans l'adresse (?onglet=comptes).
  La vraie protection est côté serveur (middleware EstAdmin) : ici, on évite seulement d'afficher une page vide.
*/
function Administration() {
  const { utilisateur } = useAuth()
  const [parametres, setParametres] = useSearchParams()

  if (utilisateur.role !== 'admin') {
    return <Navigate to="/tableau-de-bord" replace />
  }

  const onglet = ONGLETS.some((o) => o.cle === parametres.get('onglet')) ? parametres.get('onglet') : 'apercu'
  const ouvrir = (cle) => setParametres({ onglet: cle }, { replace: true })

  return (
    <MiseEnPageApp>
      <h1 className="font-titre text-4xl">Administration</h1>
      <p className="mt-1 text-encre/60">Les comptes, les contenus signalés et l'activité de Lamma.</p>

      <nav aria-label="Sections de l'administration" className="mt-6 flex gap-1 overflow-x-auto border-b border-encre/10">
        {ONGLETS.map(({ cle, libelle, Icone }) => (
          <button key={cle} type="button" onClick={() => ouvrir(cle)} aria-pressed={onglet === cle}
            className={`flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium
              ${onglet === cle ? 'border-orange text-encre' : 'border-transparent text-encre/55 hover:text-encre'}`}>
            <Icone size={16} aria-hidden="true" /> {libelle}
          </button>
        ))}
      </nav>

      {/* Chaque onglet charge ses données quand il s'ouvre */}
      <div className="mt-6">
        {onglet === 'apercu' && <Statistiques onVoirSignalements={() => ouvrir('signalements')} />}
        {onglet === 'comptes' && <Comptes />}
        {onglet === 'signalements' && <Signalements />}
        {onglet === 'journal' && <Journal />}
      </div>
    </MiseEnPageApp>
  )
}

export default Administration
