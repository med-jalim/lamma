import { useState } from 'react'
import { Flag } from 'lucide-react'
import api from '../../api/client'
import { erreursDesChamps, messageGeneral } from '../../api/erreurs'
import Alerte from '../Alerte'
import Bouton from '../Bouton'
import Fenetre from '../Fenetre'

/*
  ADM-02 : un invité signale un événement à l'équipe Lamma (contenu choquant, arnaque...).
  Le motif est obligatoire ; après l'envoi, la fenêtre affiche le remerciement.
*/
function FenetreSignalement({ ouverte, evenementId, onFermer }) {
  const [motif, setMotif] = useState('')
  const [erreur, setErreur] = useState(null)
  const [envoye, setEnvoye] = useState(null) // le message de remerciement du serveur
  const [enCours, setEnCours] = useState(false)

  async function envoyer(evenement) {
    evenement.preventDefault()
    setEnCours(true)
    setErreur(null)
    try {
      const reponse = await api.post(`/evenements/${evenementId}/signaler`, { motif })
      setEnvoye(reponse.data.message)
    } catch (e) {
      // 422 : motif trop court ou déjà signalé ; on affiche le message du serveur
      setErreur(erreursDesChamps(e).motif || messageGeneral(e))
    }
    setEnCours(false)
  }

  function fermer() {
    onFermer()
    setMotif('')
    setErreur(null)
    setEnvoye(null)
  }

  return (
    <Fenetre ouverte={ouverte} titre="Signaler cet événement" onFermer={fermer}>
      {envoye ? (
        <div className="space-y-4">
          <Alerte type="succes">{envoye}</Alerte>
          <Bouton type="button" variante="secondaire" onClick={fermer}>Fermer</Bouton>
        </div>
      ) : (
        <form onSubmit={envoyer} noValidate className="space-y-4">
          <p className="text-sm text-encre/70">
            L'équipe Lamma examinera l'événement. L'organisateur ne sait pas qui l'a signalé.
          </p>
          <div>
            <label htmlFor="motif-signalement" className="mb-1.5 block text-sm font-medium">Qu'est-ce qui ne va pas ?</label>
            <textarea id="motif-signalement" value={motif} onChange={(e) => setMotif(e.target.value)} rows={3} maxLength={500}
              aria-invalid={erreur ? 'true' : 'false'} aria-describedby={erreur ? 'motif-signalement-erreur' : undefined}
              className={`w-full resize-none rounded-xl border-2 bg-creme px-4 py-3 outline-none focus:border-orange
                ${erreur ? 'border-grenade' : 'border-encre/10 hover:border-encre/25'}`} />
            {erreur && <p id="motif-signalement-erreur" className="apparaitre mt-1.5 text-sm text-grenade">{erreur}</p>}
          </div>
          <Bouton variante="danger" enCours={enCours}><Flag size={18} aria-hidden="true" /> Envoyer le signalement</Bouton>
        </form>
      )}
    </Fenetre>
  )
}

export default FenetreSignalement
