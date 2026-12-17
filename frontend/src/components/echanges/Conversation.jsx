import { useEffect, useState } from 'react'
import { MessageCircle, Trash2 } from 'lucide-react'
import api from '../../api/client'
import { messageGeneral } from '../../api/erreurs'
import Alerte from '../Alerte'
import FenetreConfirmation from '../FenetreConfirmation'
import { SqueletteEchanges } from '../Squelettes'
import Message from './Message'
import ZoneMessage from './ZoneMessage'

// Le nombre de messages, réponses comprises (pour le compteur de la photo dans l'album)
function compter(commentaires) {
  return commentaires.reduce((total, commentaire) => total + 1 + commentaire.reponses.length, 0)
}

/*
  Échanges (COM-01 à COM-03) : une conversation.
  Elle sert à deux endroits :
  - l'onglet « Échanges » de l'événement (mediaId absent)
  - le panneau « Commentaires » d'une photo dans la visionneuse (mediaId = la photo)
  En haut : la zone pour écrire. Ensuite : les annonces épinglées, puis les messages du plus récent
  au plus ancien, chacun avec ses réponses en dessous.
  - onNombre(total) : prévient la page quand le nombre de messages change (après un envoi ou une suppression)
*/
function Conversation({ evenementId, mediaId = null, onNombre }) {
  const [donnees, setDonnees] = useState(null)        // { commentaires, personnes, est_organisateur, peut_ecrire }
  const [erreurChargement, setErreurChargement] = useState(null)
  const [reponseA, setReponseA] = useState(null)      // l'id du message auquel on est en train de répondre
  const [aSupprimer, setASupprimer] = useState(null)
  const [suppressionEnCours, setSuppressionEnCours] = useState(false)
  const [message, setMessage] = useState(null)        // { type, texte }

  const adresse = `/evenements/${evenementId}/commentaires${mediaId ? `?media_id=${mediaId}` : ''}`

  useEffect(() => {
    api.get(adresse)
      .then((reponse) => setDonnees(reponse.data))
      .catch((erreur) => setErreurChargement(messageGeneral(erreur)))
  }, [adresse])

  async function recharger() {
    const reponse = await api.get(adresse)
    setDonnees(reponse.data)
    onNombre?.(compter(reponse.data.commentaires))
  }

  // parentId : null pour un nouveau message, ou l'id du message auquel on répond
  async function envoyer(parentId, { contenu, mentions }) {
    await api.post(adresse, { contenu, mentions, parent_id: parentId })
    setReponseA(null)
    setMessage(null)
    await recharger()
  }

  async function epingler(commentaire) {
    try {
      const reponse = await api.post(`/commentaires/${commentaire.id}/epingler`)
      await recharger()
      setMessage({ type: 'succes', texte: reponse.data.message })
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
    }
  }

  async function supprimer() {
    setSuppressionEnCours(true)
    try {
      const reponse = await api.delete(`/commentaires/${aSupprimer.id}`)
      await recharger()
      setMessage({ type: 'succes', texte: reponse.data.message })
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
    }
    setSuppressionEnCours(false)
    setASupprimer(null)
  }

  if (erreurChargement) {
    return <Alerte type="erreur">{erreurChargement}</Alerte>
  }
  if (!donnees) {
    return <SqueletteEchanges />
  }

  const { commentaires, personnes, est_organisateur: estOrganisateur, peut_ecrire: peutEcrire } = donnees
  const prefixe = mediaId ? `media-${mediaId}` : 'evenement'

  return (
    <div className="space-y-5">
      {peutEcrire && (
        <ZoneMessage id={`${prefixe}-message`} personnes={personnes}
          libelle={mediaId ? 'Écrire un commentaire' : 'Écrire un message à tout le monde'}
          placeholder={mediaId ? 'Un mot sur cette photo… (@ pour citer quelqu\'un)' : 'Un message pour tout le monde… (@ pour citer quelqu\'un)'}
          onEnvoyer={(contenu) => envoyer(null, contenu)} />
      )}
      {message && <Alerte type={message.type}>{message.texte}</Alerte>}

      {commentaires.length === 0 ? (
        // État vide : une seule action, écrire le premier message (la zone juste au-dessus)
        <div className="py-6 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-menthe-pale text-menthe"><MessageCircle size={22} aria-hidden="true" /></span>
          <p className="mt-3 font-medium">{mediaId ? 'Aucun commentaire pour l\'instant' : 'Pas encore de message'}</p>
          <p className="mx-auto mt-1 max-w-xs text-pretty text-sm text-encre/60">
            {mediaId ? 'Soyez le premier à dire un mot sur cette photo.' : 'Posez une question, proposez un covoiturage ou partagez une info utile à tous.'}
          </p>
        </div>
      ) : (
        <ol className="space-y-5">
          {commentaires.map((commentaire) => (
            <li key={commentaire.id}>
              <Message commentaire={commentaire}
                peutEpingler={estOrganisateur && !mediaId}
                onRepondre={peutEcrire ? () => setReponseA(commentaire.id) : null}
                onEpingler={() => epingler(commentaire)}
                onSupprimer={() => setASupprimer(commentaire)} />

              {/* Les réponses, en retrait sous le message */}
              {(commentaire.reponses.length > 0 || reponseA === commentaire.id) && (
                <ol className="ml-[3.25rem] mt-3 space-y-3 border-l-2 border-encre/10 pl-3">
                  {commentaire.reponses.map((reponse) => (
                    <li key={reponse.id}>
                      <Message commentaire={reponse} estReponse onSupprimer={() => setASupprimer(reponse)} />
                    </li>
                  ))}
                  {reponseA === commentaire.id && (
                    <li>
                      <ZoneMessage id={`reponse-${commentaire.id}`} personnes={personnes} autoFocus
                        libelle={`Répondre à ${commentaire.auteur.prenom}`} placeholder={`Répondre à ${commentaire.auteur.prenom}…`}
                        onEnvoyer={(contenu) => envoyer(commentaire.id, contenu)} onAnnuler={() => setReponseA(null)} />
                    </li>
                  )}
                </ol>
              )}
            </li>
          ))}
        </ol>
      )}

      <FenetreConfirmation
        ouverte={aSupprimer !== null}
        titre="Supprimer ce message ?"
        texte={aSupprimer?.reponses?.length ? 'Ses réponses seront supprimées avec lui.' : 'Il disparaîtra pour tout le monde.'}
        libelle="Supprimer"
        Icone={Trash2}
        enCours={suppressionEnCours}
        onConfirmer={supprimer}
        onAnnuler={() => setASupprimer(null)}
      />
    </div>
  )
}

export default Conversation
