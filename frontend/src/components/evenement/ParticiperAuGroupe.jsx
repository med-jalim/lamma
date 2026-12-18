import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, HelpCircle, X } from 'lucide-react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import Bouton from '../Bouton'

const CHOIX = [
  { valeur: 'confirmee', libelle: 'Je viens', Icone: Check, variante: 'principal' },
  { valeur: 'peut_etre', libelle: 'Peut-être', Icone: HelpCircle, variante: 'secondaire' },
  { valeur: 'declinee', libelle: 'Je ne viens pas', Icone: X, variante: 'secondaire' },
]

/*
  EVT-02 : un membre du groupe répond à un événement réservé à son groupe, sans avoir reçu d'invitation.
  L'API lui crée son invitation, puis on ouvre sa page de réponse avec ?reponse=... :
  c'est elle qui enregistre la réponse (comme les boutons de l'e-mail d'invitation).
*/
function ParticiperAuGroupe({ evenementId, groupe }) {
  const navigate = useNavigate()
  const [enCours, setEnCours] = useState('') // la réponse en cours d'envoi
  const [erreur, setErreur] = useState('')

  async function repondre(reponse) {
    setEnCours(reponse)
    setErreur('')
    try {
      const { data } = await api.post(`/evenements/${evenementId}/participer`)
      navigate(`/invitation/${data.jeton}?reponse=${reponse}`)
    } catch (e) {
      setErreur(messageGeneral(e))
      setEnCours('')
    }
  }

  return (
    <section aria-labelledby="titre-participer" className="mt-4 rounded-3xl bg-creme p-6 lg:flex lg:items-center lg:gap-6">
      <div className="min-w-0 flex-1">
        <h2 id="titre-participer" className="font-titre text-2xl">Vous venez ?</h2>
        <p className="mt-1 text-pretty text-encre/70">Cet événement est ouvert à tous les membres de « {groupe.nom} ».</p>
        {erreur && <p role="alert" className="apparaitre mt-2 text-sm text-grenade">{erreur}</p>}
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-3 lg:mt-0">
        {CHOIX.map(({ valeur, libelle, Icone, variante }) => (
          <Bouton key={valeur} type="button" variante={variante}
            enCours={enCours === valeur} disabled={enCours !== ''} onClick={() => repondre(valeur)}>
            <Icone size={18} aria-hidden="true" /> {libelle}
          </Bouton>
        ))}
      </div>
    </section>
  )
}

export default ParticiperAuGroupe
