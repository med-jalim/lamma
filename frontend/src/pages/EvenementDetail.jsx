import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Ban, Copy, CopyPlus, ImagePlus, LayoutDashboard, Trash2 } from 'lucide-react'
import api from '../api/client'
import { messageGeneral } from '../api/erreurs'
import MiseEnPageApp from '../components/MiseEnPageApp'
import Alerte from '../components/Alerte'
import FenetreConfirmation from '../components/FenetreConfirmation'
import IconeCategorie from '../components/IconeCategorie'
import Apercu from '../components/evenement/Apercu'
import ChoixCouverture from '../components/evenement/ChoixCouverture'
import FenetreAnnulation from '../components/evenement/FenetreAnnulation'
import FenetreDuplication from '../components/evenement/FenetreDuplication'
import FicheEvenement from '../components/evenement/FicheEvenement'
import InfosEvenement from '../components/evenement/InfosEvenement'
import Invites from '../components/evenement/Invites'
import MenuSections from '../components/evenement/MenuSections'
import Taches from '../components/evenement/Taches'
import Album from '../components/album/Album'
import Budget from '../components/budget/Budget'
import Conversation from '../components/echanges/Conversation'
import Sondages from '../components/sondage/Sondages'
import { SqueletteApercu, SqueletteDetailEvenement } from '../components/Squelettes'
import { telechargerDepuisApi } from '../utils/fichiers'
import { estActif, estModifiable, sectionsVisibles } from '../utils/sectionsEvenement'

/*
  La page d'un événement (EVT-03 à EVT-07).
  - Ordinateur : à gauche, la fiche de l'événement et le menu des sections ; à droite, la section ouverte.
  - Téléphone : l'aperçu montre la fiche puis une tuile par section ; une section ouverte prend tout l'écran,
    avec une petite barre pour revenir à l'aperçu.

  key={id} : quand on passe d'un événement à un autre (par exemple vers une copie), React repart
  d'une page neuve, sans garder les messages ni les fenêtres de l'événement précédent.
*/
function EvenementDetail() {
  const { id } = useParams()
  return <PageEvenement key={id} />
}

function PageEvenement() {
  const { id } = useParams()
  // Un message envoyé par la page précédente (ex. « Copie créée en brouillon. » après une duplication)
  const { state } = useLocation()
  const navigate = useNavigate()
  // La section ouverte est gardée dans l'adresse (?onglet=taches) : elle reste ouverte si on recharge la page
  const [parametres, setParametres] = useSearchParams()
  const onglet = parametres.get('onglet') ?? 'apercu'

  const [evenement, setEvenement] = useState(null)
  const [apercu, setApercu] = useState(null)       // le résumé de chaque section (chiffres et extraits)
  const [version, setVersion] = useState(0)        // augmente quand il faut tout recharger
  const [invitations, setInvitations] = useState(0) // nombre de clics sur « Inviter » : ouvre la fenêtre d'invitation
  const [message, setMessage] = useState(state?.message ? { type: 'succes', texte: state.message } : null) // { type, texte } affiché en haut
  const [publication, setPublication] = useState(false)
  const [fenetre, setFenetre] = useState('')       // la fenêtre ouverte : 'couverture', 'duplication', 'annulation' ou 'suppression'
  const [suppressionEnCours, setSuppressionEnCours] = useState(false)

  useEffect(() => {
    api.get(`/evenements/${id}`)
      .then((reponse) => setEvenement(reponse.data.data))
      .catch(() => navigate('/evenements')) // pas le droit (403) ou introuvable (404)
  }, [id, version, navigate])

  // Les chiffres sont redemandés à chaque changement de section : ils suivent ce qu'on vient d'y faire
  useEffect(() => {
    api.get(`/evenements/${id}/apercu`)
      .then((reponse) => setApercu(reponse.data))
      .catch((erreur) => setMessage({ type: 'erreur', texte: messageGeneral(erreur) }))
  }, [id, version, onglet])

  const recharger = () => setVersion((avant) => avant + 1)
  const fermerFenetre = () => setFenetre('')

  /*
    Depuis l'aperçu, ouvrir une section ajoute une page à l'historique : le bouton « retour » du téléphone y ramène.
    D'une section à l'autre, on remplace (replace), pour ne pas empiler les pages.
  */
  function ouvrirSection(cle) {
    setMessage(null)
    setParametres(cle === 'apercu' ? {} : { onglet: cle }, { replace: onglet !== 'apercu' })
    window.scrollTo(0, 0)
  }

  function inviter() {
    ouvrirSection('invites')
    setInvitations((avant) => avant + 1)
  }

  // Publier (O4) : le serveur refuse avec un message si des informations manquent
  async function publier() {
    setPublication(true)
    setMessage(null)
    try {
      await api.post(`/evenements/${id}/publier`)
      recharger()
      setMessage({
        type: 'succes',
        texte: evenement.groupe
          ? `Événement publié ! Les membres de « ${evenement.groupe.nom} » sont prévenus.`
          : 'Événement publié ! Vous pouvez maintenant inviter vos proches.',
      })
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
    } finally {
      setPublication(false)
    }
  }

  // Supprimer un brouillon (EVT-06), appelée par la fenêtre de confirmation
  async function supprimer() {
    setSuppressionEnCours(true)
    try {
      await api.delete(`/evenements/${id}`)
      navigate('/evenements')
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
      setSuppressionEnCours(false)
      fermerFenetre()
    }
  }

  // Copier le lien public (EVT-08) dans le presse-papiers
  async function copierLien() {
    await navigator.clipboard.writeText(`${window.location.origin}/e/${evenement.jeton_public}`)
    setMessage({ type: 'succes', texte: 'Lien copié. Collez-le dans WhatsApp ou par e-mail.' })
  }

  // EVT-11 : télécharger le fichier .ics (l'API demande le jeton de connexion, d'où telechargerDepuisApi)
  async function ajouterAMonAgenda() {
    try {
      await telechargerDepuisApi(`/evenements/${id}/ics`, 'lamma-evenement.ics')
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
    }
  }

  // TAC-02 : « Je m'en occupe », depuis l'aperçu
  async function prendreTache(tache) {
    try {
      await api.post(`/taches/${tache.id}/prendre`)
      setMessage({ type: 'succes', texte: `« ${tache.titre} » est pour vous. Merci !` })
    } catch (erreur) {
      setMessage({ type: 'erreur', texte: messageGeneral(erreur) })
    }
    recharger() // même après une erreur : quelqu'un d'autre a peut-être pris la tâche
  }

  // INV-02 : la réponse de l'invité change ce qu'il peut voir (budget, votes...) et le nombre de places
  function apresReponse(invitation) {
    setEvenement({ ...evenement, mon_invitation: invitation })
    recharger()
  }

  if (!evenement) {
    return <MiseEnPageApp><SqueletteDetailEvenement /></MiseEnPageApp>
  }

  const estOrganisateur = evenement.role !== 'invite'
  const actif = estActif(evenement)
  const modifiable = estModifiable(evenement)
  const sections = sectionsVisibles(evenement)
  // Une section inconnue ou interdite dans l'adresse : on montre l'aperçu
  const section = sections.some(({ cle }) => cle === onglet) ? onglet : 'apercu'
  const dansApercu = section === 'apercu'

  // Les actions rares, rangées dans le menu « … »
  const actions = [
    evenement.jeton_public && evenement.visibilite === 'lien' && evenement.statut !== 'brouillon'
      && { libelle: 'Copier le lien', Icone: Copy, action: copierLien },
    // EVT-10 : possible même pour un événement terminé (refaire la fête de l'an dernier)
    { libelle: 'Dupliquer', Icone: CopyPlus, action: () => setFenetre('duplication') },
    modifiable && { libelle: evenement.couverture ? 'Changer la photo' : 'Ajouter une photo', Icone: ImagePlus, action: () => setFenetre('couverture') },
    actif && { libelle: 'Annuler l\'événement', Icone: Ban, danger: true, action: () => setFenetre('annulation') },
    evenement.statut === 'brouillon' && evenement.role === 'organisateur'
      && { libelle: 'Supprimer le brouillon', Icone: Trash2, danger: true, action: () => setFenetre('suppression') },
  ].filter(Boolean)

  return (
    <MiseEnPageApp>
      <Link to="/evenements" className={`items-center gap-2 text-sm font-medium text-menthe hover:underline lg:inline-flex ${dansApercu ? 'inline-flex' : 'hidden'}`}>
        <ArrowLeft size={16} aria-hidden="true" /> Mes événements
      </Link>

      {/* Téléphone, dans une section : la fiche devient une petite barre qui ramène à l'aperçu */}
      {!dansApercu && (
        <button type="button" onClick={() => ouvrirSection('apercu')}
          className="flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-creme p-2.5 text-left transition active:scale-[0.99] lg:hidden">
          {evenement.couverture
            ? <img src={evenement.couverture} alt="" width="48" height="48" className="size-12 shrink-0 rounded-xl object-cover" />
            : <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-menthe text-creme"><IconeCategorie nom={evenement.categorie.icone} taille={22} /></span>}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{evenement.titre}</span>
            <span className="block text-sm text-encre/70">Retour à l'aperçu</span>
          </span>
          <LayoutDashboard size={20} className="mr-2 shrink-0 text-menthe" aria-hidden="true" />
        </button>
      )}

      <div className="mt-4 space-y-3 empty:hidden">
        {message && <Alerte type={message.type}>{message.texte}</Alerte>}
        {evenement.statut === 'annule' && <Alerte type="erreur">Événement annulé : {evenement.motif_annulation}</Alerte>}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-5">
        <div className={dansApercu ? '' : 'hidden lg:block'}>
          <FicheEvenement evenement={evenement} actions={actions} publication={publication}
            onPublier={publier} onInviter={inviter} onCouverture={() => setFenetre('couverture')}
            onAgenda={ajouterAMonAgenda} onRepondu={apresReponse}>
            <MenuSections sections={sections} ouverte={section} apercu={apercu} evenement={evenement} onOuvrir={ouvrirSection} />
          </FicheEvenement>
        </div>

        <div className="min-w-0">
          {dansApercu && !apercu && <SqueletteApercu />}
          {dansApercu && apercu && (
            <Apercu evenement={evenement} apercu={apercu} sections={sections} publication={publication}
              onPublier={publier} onInviter={inviter} onCopierLien={copierLien} onPrendre={prendreTache} onOuvrir={ouvrirSection} />
          )}

          {/*
            Invités, Tâches et Infos restent dans la page mais cachés (hidden) quand ils ne sont pas ouverts :
            on ne recharge pas les données à chaque clic, et une saisie en cours n'est pas perdue.
            Un nouveau « key » refait le composant à neuf : pour ouvrir la fenêtre d'invitation, ou après un rechargement.
          */}
          {estOrganisateur && (
            <div hidden={section !== 'invites'}>
              <Invites key={invitations} evenementId={id} groupe={evenement.groupe} peutInviter={actif} ouvrirFenetre={invitations > 0}
                onChangement={(places) => setEvenement((avant) => ({ ...avant, places_occupees: places }))} />
            </div>
          )}
          <div hidden={section !== 'taches'}>
            <Taches key={version} evenementId={id} categorieId={evenement.categorie.id} modifiable={modifiable}
              peutPrendre={estOrganisateur || Boolean(evenement.mon_invitation)} />
          </div>
          <div hidden={section !== 'details'}><InfosEvenement evenement={evenement} /></div>

          {/* Les autres sections chargent leurs données seulement quand on les ouvre */}
          {section === 'sondages' && (
            // Appliquer un résultat change la date, le lieu ou la description de l'événement
            <Sondages evenementId={id} onEvenementChange={(nouveau) => setEvenement((avant) => ({ ...avant, ...nouveau }))} />
          )}
          {section === 'budget' && <Budget evenementId={id} titre={evenement.titre} />}
          {section === 'echanges' && (
            <section aria-labelledby="titre-echanges" className="max-w-2xl">
              <h2 id="titre-echanges" className="font-titre text-3xl">Échanges</h2>
              <p className="mb-5 mt-1 text-sm text-encre/70">Les messages de tous les participants. Tapez @ pour prévenir quelqu'un par e-mail.</p>
              <Conversation evenementId={id} />
            </section>
          )}
          {section === 'album' && <Album evenementId={id} titre={evenement.titre} />}
        </div>
      </div>

      {estOrganisateur && (
        <>
          <ChoixCouverture evenement={evenement} ouverte={fenetre === 'couverture'} onFermer={fermerFenetre}
            onChangement={(nouveau) => setEvenement((avant) => ({ ...avant, couverture: nouveau.couverture }))} />
          <FenetreDuplication evenement={evenement} ouverte={fenetre === 'duplication'} onFermer={fermerFenetre} />
          <FenetreAnnulation evenementId={id} ouverte={fenetre === 'annulation'} onFermer={fermerFenetre} onAnnule={recharger} />
          <FenetreConfirmation
            ouverte={fenetre === 'suppression'}
            titre="Supprimer ce brouillon ?"
            texte={`« ${evenement.titre} » disparaîtra de vos événements.`}
            libelle="Supprimer"
            enCours={suppressionEnCours}
            onConfirmer={supprimer}
            onAnnuler={fermerFenetre}
          />
        </>
      )}
    </MiseEnPageApp>
  )
}

export default EvenementDetail
