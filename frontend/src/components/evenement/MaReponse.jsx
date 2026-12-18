import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, HelpCircle, LoaderCircle, X } from 'lucide-react'
import api from '../../api/client'
import { erreursDesChamps, messageGeneral } from '../../api/erreurs'
import { reponses } from '../../utils/invitations'
import { estActif } from '../../utils/sectionsEvenement'

const CHOIX = [
  { valeur: 'confirmee', libelle: 'Je viens', Icone: Check, couleur: 'border-menthe bg-menthe text-creme' },
  { valeur: 'peut_etre', libelle: 'Peut-être', Icone: HelpCircle, couleur: 'border-orange bg-orange text-encre' },
  { valeur: 'declinee', libelle: 'Non', Icone: X, couleur: 'border-encre bg-encre text-creme' },
]

/*
  La réponse d'un invité connecté, directement sur la page de l'événement : un toucher l'enregistre.
  - onRepondu(invitation) : appelée avec la réponse enregistrée sur le serveur
  EVT-02 : un membre du groupe n'a pas encore d'invitation ; l'API la crée à sa première réponse.
*/
function MaReponse({ evenement, onRepondu }) {
  const [enCours, setEnCours] = useState('') // la réponse en cours d'envoi
  const [erreur, setErreur] = useState('')
  const invitation = evenement.mon_invitation
  const statut = invitation?.statut ?? 'sans_reponse'
  const choisie = statut === 'liste_attente' ? 'confirmee' : statut // en liste d'attente, on a bien répondu « Je viens »

  async function repondre(reponse) {
    setEnCours(reponse)
    setErreur('')
    try {
      const jeton = invitation?.jeton ?? (await api.post(`/evenements/${evenement.id}/participer`)).data.jeton
      const { data } = await api.put(`/invitations/${jeton}`, {
        reponse,
        // On renvoie aussi ce qui était déjà enregistré, pour ne pas l'effacer
        nb_accompagnants: invitation?.nb_accompagnants ?? 0,
        regime: invitation?.regime ?? '',
      })
      onRepondu({ ...data.invitation, jeton })
    } catch (e) {
      setErreur(Object.values(erreursDesChamps(e))[0] ?? messageGeneral(e))
    } finally {
      setEnCours('')
    }
  }

  // Événement terminé ou annulé : on montre la réponse, sans pouvoir la changer
  if (!estActif(evenement)) {
    return invitation && (
      <p className="text-sm">
        Votre réponse :{' '}
        <span className={`rounded-full px-3 py-1 font-medium ${reponses[statut].couleur}`}>{reponses[statut].libelle}</span>
      </p>
    )
  }

  return (
    <section aria-label="Votre réponse">
      {statut === 'sans_reponse' && <h2 className="mb-2 font-titre text-xl">Vous venez ?</h2>}
      <div className="grid grid-cols-3 gap-2">
        {CHOIX.map(({ valeur, libelle, Icone, couleur }) => (
          <button key={valeur} type="button" aria-pressed={choisie === valeur} disabled={enCours !== ''}
            onClick={() => choisie !== valeur && repondre(valeur)}
            className={`flex h-17 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 text-sm font-medium
              transition active:scale-[0.97] disabled:cursor-wait ${choisie === valeur ? couleur : 'border-encre/10 hover:border-encre/30'}`}>
            {enCours === valeur
              ? <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />
              : <Icone size={20} aria-hidden="true" />}
            {libelle}
          </button>
        ))}
      </div>

      {erreur && <p role="alert" className="apparaitre mt-2 text-sm text-grenade">{erreur}</p>}
      {statut === 'liste_attente' && (
        <p className="mt-2 text-pretty text-sm text-encre/70">C'est complet : vous êtes sur la liste d'attente. Nous vous écrirons si une place se libère.</p>
      )}
      {!invitation && evenement.groupe && (
        <p className="mt-2 text-pretty text-sm text-encre/70">Ouvert à tous les membres de « {evenement.groupe.nom} ».</p>
      )}
      {/* INV-04 et INV-05 : les accompagnants et le régime se règlent sur la page de l'invitation */}
      {['confirmee', 'peut_etre'].includes(choisie) && (
        <Link to={`/invitation/${invitation.jeton}`} className="mt-1 inline-block py-2 text-sm font-medium text-menthe hover:underline">
          {evenement.max_accompagnants > 0 ? 'Accompagnants et régime' : 'Préciser un régime ou une allergie'}
        </Link>
      )}
    </section>
  )
}

export default MaReponse
