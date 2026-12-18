import { useEffect, useState } from 'react'
import { CalendarCheck, Lock, Plus, Trash2, Vote } from 'lucide-react'
import api from '../../api/client'
import { erreursDesChamps, messageGeneral } from '../../api/erreurs'
import Alerte from '../Alerte'
import Bouton from '../Bouton'
import Fenetre from '../Fenetre'
import FenetreConfirmation from '../FenetreConfirmation'
import { SqueletteSondages } from '../Squelettes'
import CarteSondage from './CarteSondage'
import FormulaireSondage from './FormulaireSondage'
import { TYPES_SONDAGE, texteOption } from '../../utils/sondages'

// La question posée avant chaque action de l'organisateur
function confirmation({ nom, sondage, option }) {
  if (nom === 'cloturer') {
    return { titre: 'Clôturer ce sondage ?', texte: 'Plus personne ne pourra voter ni changer son vote.', libelle: 'Clôturer', Icone: Lock, variante: 'principal' }
  }
  if (nom === 'supprimer') {
    return { titre: 'Supprimer ce sondage ?', texte: `« ${sondage.question} » et tous ses votes seront effacés.`, libelle: 'Supprimer', Icone: Trash2 }
  }
  return { titre: `Choisir « ${texteOption(sondage.type, option.libelle)} » ?`, texte: TYPES_SONDAGE[sondage.type].effet, libelle: 'Appliquer', Icone: CalendarCheck, variante: 'principal' }
}

/*
  Module Sondages (SON-01 à SON-03) : l'onglet « Sondages » de la page d'un événement.
  Chaque action renvoie la liste à jour : on remplace simplement nos données par la réponse du serveur.
  - onEvenementChange(evenement) : appelée quand un résultat a changé la date, le lieu ou la description
*/
function Sondages({ evenementId, onEvenementChange }) {
  const [donnees, setDonnees] = useState(null) // { est_organisateur, evenement_actif, peut_voter, sondages }
  const [erreurChargement, setErreurChargement] = useState('')
  const [message, setMessage] = useState(null)       // { type, texte }
  const [creation, setCreation] = useState(false)    // fenêtre « Nouveau sondage » ouverte ?
  const [action, setAction] = useState(null)         // { nom, sondage, option } : en attente de confirmation
  const [actionEnCours, setActionEnCours] = useState(false)

  useEffect(() => {
    api.get(`/evenements/${evenementId}/sondages`)
      .then((reponse) => setDonnees(reponse.data))
      .catch((erreur) => setErreurChargement(messageGeneral(erreur)))
  }, [evenementId])

  function montrerErreur(erreur) {
    setMessage({ type: 'erreur', texte: messageGeneral(erreur) || Object.values(erreursDesChamps(erreur))[0] })
  }

  // Les erreurs 422 remontent jusqu'au formulaire, qui les affiche sous les champs (pas de try ici)
  async function creer(champs) {
    const { data } = await api.post(`/evenements/${evenementId}/sondages`, champs)
    setDonnees(data)
    setCreation(false)
    setMessage({ type: 'succes', texte: data.message })
  }

  async function voter(sondage, options) {
    setMessage(null)
    try {
      setDonnees((await api.put(`/sondages/${sondage.id}/vote`, { options })).data)
    } catch (erreur) {
      montrerErreur(erreur)
    }
  }

  // Appelée par la fenêtre de confirmation
  async function confirmer() {
    const { nom, sondage, option } = action
    setActionEnCours(true)
    try {
      const { data } = nom === 'supprimer'
        ? await api.delete(`/sondages/${sondage.id}`)
        : await api.post(`/sondages/${sondage.id}/${nom}`, { option_id: option?.id })
      setDonnees(data)
      setMessage({ type: 'succes', texte: data.message })
      if (data.evenement) onEvenementChange(data.evenement)
    } catch (erreur) {
      montrerErreur(erreur)
    }
    setActionEnCours(false)
    setAction(null)
  }

  if (erreurChargement) {
    return <div className="mt-8"><Alerte type="erreur">{erreurChargement}</Alerte></div>
  }
  if (!donnees) {
    return <SqueletteSondages />
  }

  const { sondages, est_organisateur: estOrganisateur, evenement_actif: evenementActif, peut_voter: peutVoter } = donnees
  const peutCreer = estOrganisateur && evenementActif
  const ouverts = sondages.some((sondage) => sondage.ouvert)

  return (
    <section aria-labelledby="titre-sondages" className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="titre-sondages" className="font-titre text-3xl">Sondages</h2>
        {peutCreer && sondages.length > 0 && (
          <Bouton type="button" pleineLargeur={false} onClick={() => setCreation(true)}><Plus size={18} aria-hidden="true" /> Nouveau sondage</Bouton>
        )}
      </div>

      {message && <div className="mt-4"><Alerte type={message.type}>{message.texte}</Alerte></div>}
      {evenementActif && !peutVoter && ouverts && (
        <div className="mt-4"><Alerte type="info">Confirmez votre venue pour pouvoir voter.</Alerte></div>
      )}

      {sondages.length === 0 ? (
        <div className="mt-4 rounded-3xl bg-creme p-8 text-center">
          <Vote size={32} className="mx-auto text-menthe" aria-hidden="true" />
          <p className="mt-3 font-titre text-2xl">Pas encore de sondage</p>
          <p className="mx-auto mt-1 max-w-md text-pretty text-encre/70">
            {peutCreer ? 'Demandez à tout le monde la date, le lieu, le menu ou l\'activité. Chacun vote en un toucher.' : 'Les sondages des organisateurs s\'afficheront ici.'}
          </p>
          {peutCreer && (
            <div className="mt-5 flex justify-center">
              <Bouton type="button" pleineLargeur={false} onClick={() => setCreation(true)}><Plus size={18} aria-hidden="true" /> Lancer un sondage</Bouton>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {sondages.map((sondage) => (
            <CarteSondage key={sondage.id} sondage={sondage} peutVoter={peutVoter} estOrganisateur={estOrganisateur} evenementActif={evenementActif}
              onVoter={(options) => voter(sondage, options)}
              onAction={(nom, option) => setAction({ nom, sondage, option })} />
          ))}
        </div>
      )}

      <Fenetre ouverte={creation} titre="Nouveau sondage" onFermer={() => setCreation(false)}>
        {creation && <FormulaireSondage onEnregistrer={creer} onAnnuler={() => setCreation(false)} />}
      </Fenetre>

      <FenetreConfirmation ouverte={action !== null} {...(action ? confirmation(action) : {})}
        enCours={actionEnCours} onConfirmer={confirmer} onAnnuler={() => setAction(null)} />
    </section>
  )
}

export default Sondages
