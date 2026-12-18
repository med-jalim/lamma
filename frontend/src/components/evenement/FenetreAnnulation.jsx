import { useState } from 'react'
import api from '../../api/client'
import { erreursDesChamps, messageGeneral } from '../../api/erreurs'
import Bouton from '../Bouton'
import Champ from '../Champ'
import Fenetre from '../Fenetre'

/*
  EVT-05 / O7 : annuler un événement, avec un motif obligatoire envoyé à tous les invités.
  - onAnnule(evenement) : appelée avec l'événement à jour, une fois l'annulation enregistrée
*/
function FenetreAnnulation({ evenementId, ouverte, onFermer, onAnnule }) {
  const [motif, setMotif] = useState('')
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)

  async function annuler(e) {
    e.preventDefault()
    setEnCours(true)
    setErreur('')
    try {
      const reponse = await api.post(`/evenements/${evenementId}/annuler`, { motif })
      onAnnule(reponse.data.data)
      onFermer()
    } catch (e) {
      setErreur(erreursDesChamps(e).motif ?? messageGeneral(e))
    } finally {
      setEnCours(false)
    }
  }

  return (
    <Fenetre ouverte={ouverte} titre="Annuler l'événement ?" onFermer={onFermer}>
      <form onSubmit={annuler} noValidate>
        <p className="mb-4 text-pretty text-encre/70">Tous les invités reçoivent un e-mail avec votre motif. On ne peut pas revenir en arrière.</p>
        <Champ label="Motif" name="motif" placeholder="Il va pleuvoir…"
          value={motif} onChange={(e) => setMotif(e.target.value)} erreur={erreur} />
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <Bouton type="button" variante="secondaire" onClick={onFermer}>Garder l'événement</Bouton>
          <Bouton variante="danger" enCours={enCours}>Confirmer l'annulation</Bouton>
        </div>
      </form>
    </Fenetre>
  )
}

export default FenetreAnnulation
